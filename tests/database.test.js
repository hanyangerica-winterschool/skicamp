import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

test("PostgreSQL enforces anonymous submission, administrator-only reads and role revocation", async () => {
  const db = new PGlite();
  try {
    // Reproduce Supabase's database roles and authenticated user identity locally.
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role bypassrls;
      create schema auth;
      create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql stable as
        'select nullif(current_setting(''request.jwt.claim.sub'', true), '''')::uuid';
      grant usage on schema auth to anon, authenticated;
      insert into auth.users values ('00000000-0000-4000-8000-000000000001'), ('00000000-0000-4000-8000-000000000002');
    `);
    await db.exec(
      await readFile(
        new URL("../supabase/schema.sql", import.meta.url),
        "utf8",
      ),
    );
    const adminSql = await readFile(
      new URL("../supabase/admin.sql", import.meta.url),
      "utf8",
    );
    await db.exec(adminSql);
    await db.exec(adminSql); // Migration is repeatable.
    await db.exec(
      `insert into public.ski_camp_admins(user_id) values ('00000000-0000-4000-8000-000000000001'); set role anon;`,
    );
    await db.exec(`insert into public.ski_camp_responses(camp_date,student_id,email,english_name,home_university,ski_level,privacy_consent)
      values ('2027-01-23','001234','test@example.com','Test Student','Test University','beginner',true);`);
    await assert.rejects(
      db.query("select * from public.ski_camp_responses"),
      /permission denied/,
    );
    await assert.rejects(
      db.query("select user_id from public.ski_camp_admins"),
      /permission denied/,
    );

    await db.exec(
      `reset role; set role authenticated; set request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';`,
    );
    assert.equal(
      (await db.query("select * from public.ski_camp_responses")).rows.length,
      0,
    );
    assert.equal(
      (await db.query("select user_id from public.ski_camp_admins")).rows
        .length,
      0,
    );
    await assert.rejects(
      db.query(
        "insert into public.ski_camp_admins(user_id) values ('00000000-0000-4000-8000-000000000002')",
      ),
      /permission denied/,
    );
    // A forged client-side role setting does not confer membership.
    await db.exec(`set request.jwt.claim.role = 'admin';`);
    assert.equal(
      (await db.query("select * from public.ski_camp_responses")).rows.length,
      0,
    );

    await db.exec(
      `set request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';`,
    );
    assert.equal(
      (await db.query("select * from public.ski_camp_responses")).rows.length,
      1,
    );
    await assert.rejects(
      db.query("delete from public.ski_camp_responses"),
      /permission denied/,
    );
    await db.exec(
      `reset role; delete from public.ski_camp_admins; set role authenticated;`,
    );
    assert.equal(
      (await db.query("select * from public.ski_camp_responses")).rows.length,
      0,
    );
  } finally {
    await db.close();
  }
});
