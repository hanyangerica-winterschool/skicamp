import Papa from "papaparse";
import { CAMP_DATE } from "./survey.js";

const PAGE_SIZE = 500;
const EXPORT_COLUMNS =
  "id,created_at,camp_date,student_id,email,english_name,home_university,ski_level,privacy_consent";
const LEVEL_NAMES = {
  beginner: "초급 (Beginner)",
  intermediate: "중급 (Intermediate)",
  advanced: "상급 (Advanced)",
};
const kst = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

export async function requireAdmin(client, signal) {
  signal?.throwIfAborted();
  if (!client) throw new Error("not-configured");
  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser();
  signal?.throwIfAborted();
  if (authError || !user) throw new Error("not-authorized");
  let query = client
    .from("ski_camp_admins")
    .select("user_id")
    .eq("user_id", user.id);
  if (signal) query = query.abortSignal(signal);
  const { data, error } = await query.maybeSingle();
  signal?.throwIfAborted();
  if (error) throw error;
  if (!data) throw new Error("not-authorized");
  return user;
}

export async function getResponseCount(client, signal) {
  await requireAdmin(client, signal);
  let query = client
    .from("ski_camp_responses")
    .select("id", { count: "exact", head: true })
    .eq("camp_date", CAMP_DATE);
  if (signal) query = query.abortSignal(signal);
  const { count, error } = await query;
  signal?.throwIfAborted();
  if (error) throw error;
  return count ?? 0;
}

export async function fetchAllResponses(
  client,
  { signal, onProgress = () => {} } = {},
) {
  await requireAdmin(client, signal);
  const rows = [];
  let lastId = null;
  // A stable cursor avoids the API's default row limit and offset-page shifts.
  // Responses arriving after export starts belong to the next export.
  const cutoff = new Date().toISOString();
  while (true) {
    signal?.throwIfAborted();
    let query = client
      .from("ski_camp_responses")
      .select(EXPORT_COLUMNS)
      .eq("camp_date", CAMP_DATE)
      .lte("created_at", cutoff)
      .order("id", { ascending: true })
      .limit(PAGE_SIZE);
    if (lastId) query = query.gt("id", lastId);
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query;
    signal?.throwIfAborted();
    if (error) throw error; // Never download an incomplete export.
    if (!data?.length) break;
    const nextId = data.at(-1).id;
    if (lastId && nextId <= lastId) throw new Error("invalid-pagination");
    rows.push(...data);
    lastId = nextId;
    onProgress(rows.length);
  }
  // Recheck after pagination in case access was revoked during the download.
  await requireAdmin(client, signal);
  return rows;
}

export function responsesToCsv(rows) {
  const fields = [
    "응답 ID",
    "제출일시 (한국시간)",
    "행사일",
    "학번",
    "이메일",
    "영문 이름",
    "소속 대학",
    "스키 수준",
    "개인정보 동의",
  ];
  const data = rows.map((row) => [
    row.id,
    kst.format(new Date(row.created_at)),
    row.camp_date,
    row.student_id,
    row.email,
    row.english_name,
    row.home_university,
    LEVEL_NAMES[row.ski_level] || row.ski_level,
    row.privacy_consent ? "동의" : "미동의",
  ]);
  return (
    "\uFEFF" +
    Papa.unparse(
      { fields, data },
      {
        quotes: true,
        newline: "\r\n",
        escapeFormulae: /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/,
      },
    )
  );
}

export function downloadCsv(csv) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `HEWS_ski_camp_${CAMP_DATE}_${new Date().toISOString().replace(/[:.]/g, "-")}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
