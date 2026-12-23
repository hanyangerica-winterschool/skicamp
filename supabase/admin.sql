-- Apply AFTER schema.sql in Supabase SQL Editor. Safe to re-run.
-- Only the project administrator can add/remove members through SQL Editor.
begin;

create table if not exists public.ski_camp_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.ski_camp_admins enable row level security;
revoke all on public.ski_camp_admins from public, anon, authenticated;
grant select (user_id) on public.ski_camp_admins to authenticated;
grant all on public.ski_camp_admins to service_role;

drop policy if exists "Admins can check their membership" on public.ski_camp_admins;
create policy "Admins can check their membership"
  on public.ski_camp_admins for select to authenticated
  using (user_id = (select auth.uid()));

alter table public.ski_camp_responses enable row level security;
revoke select on public.ski_camp_responses from public, anon;
grant select on public.ski_camp_responses to authenticated;
drop policy if exists "Only camp admins can read responses" on public.ski_camp_responses;
create policy "Only camp admins can read responses"
  on public.ski_camp_responses for select to authenticated
  using (exists (
    select 1 from public.ski_camp_admins
    where user_id = (select auth.uid())
  ));

commit;

-- NEXT: Authentication > Users > Add user > Create new user (email/password).
-- Copy that user's UUID and run separately (replace the placeholder):
-- insert into public.ski_camp_admins (user_id)
-- values ('REPLACE_WITH_AUTH_USER_UUID') on conflict (user_id) do nothing;

-- To revoke access, run separately with the actual UUID:
-- delete from public.ski_camp_admins where user_id = 'REPLACE_WITH_AUTH_USER_UUID';
