-- Run once in Supabase Dashboard > SQL Editor.
begin;

create table if not exists public.ski_camp_responses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  camp_date date not null check (camp_date = date '2027-01-23'),
  student_id text not null check (student_id ~ '^[A-Z0-9-]{1,30}$'),
  email text not null check (char_length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  english_name text not null check (char_length(btrim(english_name)) between 1 and 120),
  home_university text not null check (char_length(btrim(home_university)) between 1 and 200),
  ski_level text not null check (ski_level in ('beginner', 'intermediate', 'advanced')),
  privacy_consent boolean not null check (privacy_consent = true),
  constraint one_response_per_student_per_camp unique (camp_date, student_id)
);

alter table public.ski_camp_responses enable row level security;

-- Public visitors may submit only. Reading, editing and deleting responses are
-- restricted to administrators through the Supabase Dashboard/server role.
revoke all on public.ski_camp_responses from anon, authenticated;
grant insert (camp_date, student_id, email, english_name, home_university, ski_level, privacy_consent)
  on public.ski_camp_responses to anon, authenticated;
grant all on public.ski_camp_responses to service_role;

drop policy if exists "Participants can submit a survey" on public.ski_camp_responses;
create policy "Participants can submit a survey"
  on public.ski_camp_responses for insert to anon, authenticated
  with check (camp_date = date '2027-01-23' and privacy_consent = true);

commit;
