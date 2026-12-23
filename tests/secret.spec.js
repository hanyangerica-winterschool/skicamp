import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import Papa from "papaparse";

const user = {
  id: "00000000-0000-4000-8000-000000000001",
  aud: "authenticated",
  role: "authenticated",
  email: "admin@example.com",
};
const row = {
  id: "00000000-0000-4000-8000-000000000003",
  created_at: "2026-12-20T01:00:00Z",
  camp_date: "2027-01-23",
  student_id: "001234",
  email: "student@example.com",
  english_name: "Student Example",
  home_university: "汉阳 ERICA",
  ski_level: "advanced",
  privacy_consent: true,
};

async function mockAdmin(
  page,
  { isAdmin = true, loginFails = false, delayExport = false } = {},
) {
  const calls = { responseReads: 0 };
  await page.route("https://ski-camp-test.supabase.co/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/token")) {
      return route.fulfill({
        status: loginFails ? 400 : 200,
        contentType: "application/json",
        body: JSON.stringify(
          loginFails
            ? {
                error: "invalid_grant",
                error_description: "Invalid login credentials",
              }
            : {
                access_token: "test-access-token",
                refresh_token: "test-refresh-token",
                expires_in: 3600,
                expires_at: Math.floor(Date.now() / 1000) + 3600,
                token_type: "bearer",
                user,
              },
        ),
      });
    }
    if (url.pathname.endsWith("/user")) return route.fulfill({ json: user });
    if (url.pathname.endsWith("/logout")) return route.fulfill({ status: 204 });
    if (url.pathname.endsWith("/ski_camp_admins"))
      return route.fulfill({ json: isAdmin ? [{ user_id: user.id }] : [] });
    if (url.pathname.endsWith("/ski_camp_responses")) {
      calls.responseReads++;
      if (route.request().method() === "HEAD")
        return route.fulfill({
          status: 200,
          headers: {
            "content-range": "0-0/1",
            "access-control-expose-headers": "content-range",
          },
        });
      if (delayExport)
        await new Promise((resolve) => setTimeout(resolve, 1200));
      return route
        .fulfill({ json: url.searchParams.has("id") ? [] : [row] })
        .catch(() => {});
    }
    return route.abort();
  });
  return calls;
}

async function login(page) {
  await page.locator("#admin-email").fill("admin@example.com");
  await page.locator("#admin-password").fill("test-password");
  await page.getByRole("button", { name: "문 열기" }).click();
}

test("editing slopes to hews reveals only the login door, not survey records", async ({
  page,
}) => {
  const calls = await mockAdmin(page);
  await page.goto("/");
  await expect(
    page.getByRole("link", { name: /비밀의 문 들어가기/ }),
  ).toHaveCount(0);
  await page.locator("#page-title > span").evaluate((element) => {
    const text = [...element.childNodes].find(
      (node) =>
        node.nodeType === Node.TEXT_NODE &&
        node.textContent.includes("slopes!"),
    );
    text.textContent = text.textContent.replace("slopes!", "hews!");
  });
  await page.getByRole("link", { name: /비밀의 문 들어가기/ }).click();
  await expect(page).toHaveURL(/\/secret\/?$/);
  await expect(
    page.getByRole("heading", { name: "비밀의 문을 찾았네요." }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /CSV 다운로드/ })).toHaveCount(
    0,
  );
  expect(calls.responseReads).toBe(0);
});

test("direct visits and invalid or non-admin logins cannot read responses", async ({
  page,
}) => {
  const calls = await mockAdmin(page, { isAdmin: false });
  await page.goto("/secret/");
  await login(page);
  await expect(page.getByRole("alert")).toContainText("관리자로 등록된 계정만");
  await expect(page.getByRole("button", { name: /CSV 다운로드/ })).toHaveCount(
    0,
  );
  expect(calls.responseReads).toBe(0);
});

test("wrong password stays locked", async ({ page }) => {
  const calls = await mockAdmin(page, { loginFails: true });
  await page.goto("/secret");
  await login(page);
  await expect(page.getByRole("alert")).toContainText("이메일 또는 비밀번호");
  expect(calls.responseReads).toBe(0);
});

test("verified admin can export CSV, lock the door, and must log in again when reopening", async ({
  page,
}) => {
  await mockAdmin(page);
  await page.goto("/secret");
  await login(page);
  await expect(
    page.getByRole("heading", { name: "겨울의 기록 보관함" }),
  ).toBeVisible();
  const downloadEvent = page.waitForEvent("download");
  await expect(page.locator(".admin-stats strong").first()).toHaveText("1명");
  await page.getByRole("button", { name: /CSV 다운로드/ }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toMatch(
    /^HEWS_ski_camp_2027-01-23_.*\.csv$/,
  );
  const csv = await readFile(await download.path(), "utf8");
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  expect(Papa.parse(csv, { header: true }).data[0]["학번"]).toBe("001234");
  expect(Papa.parse(csv, { header: true }).data[0]["스키 수준"]).toBe(
    "상급 (Advanced)",
  );
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).filter((key) =>
        /auth-token|admin.*session/.test(key),
      ),
    ),
  ).toEqual([]);
  await page.getByRole("button", { name: "문 잠그기" }).click();
  await expect(page.locator("#page-title")).toContainText("slopes!");
  await expect(
    page.getByRole("link", { name: /비밀의 문 들어가기/ }),
  ).toHaveCount(0);
  await page.goto("/secret");
  await expect(page.getByRole("button", { name: "문 열기" })).toBeVisible();
  await expect(page.getByRole("button", { name: /CSV 다운로드/ })).toHaveCount(
    0,
  );
});

test("locking cancels an in-flight CSV export", async ({ page }) => {
  await mockAdmin(page, { delayExport: true });
  let downloads = 0;
  page.on("download", () => {
    downloads++;
  });
  await page.goto("/secret");
  await login(page);
  await page.getByRole("button", { name: /CSV 다운로드/ }).click();
  await page.getByRole("button", { name: "문 잠그기" }).click();
  await expect(page.locator("#page-title")).toBeVisible();
  await page.waitForTimeout(1400);
  expect(downloads).toBe(0);
});

test("admin view fits a small mobile screen and refresh locks it", async ({
  page,
}) => {
  await mockAdmin(page);
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/secret");
  await login(page);
  await expect(
    page.getByRole("heading", { name: "겨울의 기록 보관함" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.reload();
  await expect(page.getByRole("button", { name: "문 열기" })).toBeVisible();
});

test("the door automatically locks after 15 minutes without activity", async ({
  page,
}) => {
  await mockAdmin(page);
  await page.clock.install();
  await page.goto("/secret");
  await login(page);
  await expect(
    page.getByRole("heading", { name: "겨울의 기록 보관함" }),
  ).toBeVisible();
  await page.clock.fastForward(15 * 60 * 1000 + 15000);
  await expect(page.locator("#page-title")).toBeVisible();
  await page.goto("/secret/");
  await expect(page.getByRole("button", { name: "문 열기" })).toBeVisible();
});
