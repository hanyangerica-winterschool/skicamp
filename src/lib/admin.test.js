import test from "node:test";
import assert from "node:assert/strict";
import Papa from "papaparse";
import { fetchAllResponses, responsesToCsv } from "./admin.js";

const record = {
  id: "00000000-0000-4000-8000-000000000001",
  created_at: "2026-12-23T01:30:00Z",
  camp_date: "2027-01-23",
  student_id: "001234",
  email: "student@example.com",
  english_name: "Student Example",
  home_university: '한양, "ERICA"\n大学',
  ski_level: "intermediate",
  privacy_consent: true,
};

function fakeClient(
  pages,
  { allowed = true, failPage = -1, onPage = () => {} } = {},
) {
  let page = 0;
  const cursors = [];
  const client = {
    auth: {
      getUser: async () => ({ data: { user: { id: "admin" } }, error: null }),
    },
    from(table) {
      const query = {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        lte() {
          return this;
        },
        order() {
          return this;
        },
        limit() {
          return this;
        },
        abortSignal() {
          return this;
        },
        gt(_column, cursor) {
          cursors.push(cursor);
          return this;
        },
        maybeSingle: async () => ({
          data: allowed ? { user_id: "admin" } : null,
          error: null,
        }),
        then(resolve, reject) {
          assert.equal(table, "ski_camp_responses");
          const index = page++;
          onPage(index);
          return Promise.resolve(
            index === failPage
              ? { data: null, error: new Error("network-failed") }
              : { data: pages[index] || [], error: null },
          ).then(resolve, reject);
        },
      };
      return query;
    },
  };
  return {
    client,
    cursors,
    get reads() {
      return page;
    },
  };
}

test("CSV preserves Chinese, Korean, commas, quotes, newlines and UTF-8 BOM", () => {
  const csv = responsesToCsv([record]);
  assert.equal(csv.charCodeAt(0), 0xfeff);
  const parsed = Papa.parse(csv, { header: true }).data[0];
  assert.equal(parsed["학번"], "001234");
  assert.equal(parsed["소속 대학"], record.home_university);
  assert.equal(parsed["스키 수준"], "중급 (Intermediate)");
  assert.equal(parsed["제출일시 (한국시간)"], "2026-12-23 10:30:00");
  assert.ok(responsesToCsv([]).includes("학번"));
});

test("CSV neutralizes spreadsheet formulas, including whitespace-prefixed input", () => {
  for (const value of [
    "=1+1",
    "+123",
    "-123",
    "@SUM(1)",
    "\t=1+1",
    "\r=1",
    "  =1+1",
  ]) {
    const row = Papa.parse(
      responsesToCsv([{ ...record, english_name: value }]),
      { header: true },
    ).data[0];
    assert.equal(row["영문 이름"], "'" + value);
  }
});

test("export fetches more than 1,000 rows and respects lower server page limits", async () => {
  const rows = Array.from({ length: 1203 }, (_, i) => ({
    ...record,
    id: String(i).padStart(8, "0"),
  }));
  const pages = Array.from({ length: 13 }, (_, i) =>
    rows.slice(i * 100, (i + 1) * 100),
  );
  const fixture = fakeClient(pages);
  const result = await fetchAllResponses(fixture.client);
  assert.equal(result.length, 1203);
  assert.equal(fixture.reads, 14);
  assert.equal(fixture.cursors[0], "00000099");
  assert.equal(result.at(-1).id, "00001202");
});

test("non-admin export is denied without fetching survey data", async () => {
  const fixture = fakeClient([[record]], { allowed: false });
  await assert.rejects(fetchAllResponses(fixture.client), /not-authorized/);
  assert.equal(fixture.reads, 0);
});

test("export rejects page failures and cancelled operations instead of returning partial CSV", async () => {
  const fixture = fakeClient([[record]], { failPage: 1 });
  await assert.rejects(fetchAllResponses(fixture.client), /network-failed/);
  const controller = new AbortController();
  const cancelled = fakeClient([[record]], {
    onPage: () => controller.abort(),
  });
  await assert.rejects(
    fetchAllResponses(cancelled.client, { signal: controller.signal }),
    { name: "AbortError" },
  );
});
