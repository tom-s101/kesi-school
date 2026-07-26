-- ============================================================================
-- KESI Portal — Migration 004
-- Correct school names, open signup (no whitelist), teacher self-service sections
-- ============================================================================
-- HOW TO USE: Supabase SQL Editor → paste and Run.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Remove the email whitelist trigger so any email can create an account
-- ---------------------------------------------------------------------------
drop trigger if exists check_email_whitelist_trigger on auth.users;

-- ---------------------------------------------------------------------------
-- 2. Replace school records with correct campus names
-- ---------------------------------------------------------------------------
-- Clear old schools (cascades to profiles.school_id → sets null, safe)
delete from schools;

insert into schools (id, name, town, level) values
  ('agbalite',     'KESI Agbalite',     'Paluan',              'Elementary'),
  ('pinagbayanan', 'KESI Pinagbayanan', 'Paluan',              'Elementary'),
  ('binuangan',    'KESI Binuangan',    'Paluan',              'Elementary'),
  ('baraas',       'KESI Baraas',       'Occidental Mindoro',  'Elementary'),
  ('sulongipil',   'KESI Sulong Ipil',  'Occidental Mindoro',  'Elementary'),
  ('kaupawan',     'Kaupawan Academy',  'Mamburao',            'Junior & Senior High')
on conflict (id) do update set name = excluded.name, town = excluded.town, level = excluded.level;

-- ---------------------------------------------------------------------------
-- 3. Allow teachers to create and manage sections for their own school
--    (needed for the self-service onboarding wizard on the dashboard)
-- ---------------------------------------------------------------------------
drop policy if exists "sections_write" on sections;
create policy "sections_write" on sections for all to authenticated
  using (
    auth_role() = 'org_admin'
    or (auth_role() = 'school_admin' and school_id = auth_school_id())
    or school_id = auth_school_id()
  )
  with check (
    auth_role() = 'org_admin'
    or (auth_role() = 'school_admin' and school_id = auth_school_id())
    or school_id = auth_school_id()
  );

-- Also let teachers see all sections at their school (not just sections they advise)
drop policy if exists "sections_select" on sections;
create policy "sections_select" on sections for select to authenticated
  using (
    auth_role() = 'org_admin'
    or school_id = auth_school_id()
    or adviser_profile_id = auth.uid()
  );

-- ---------------------------------------------------------------------------
-- 4. Also update the handle_new_user trigger to save school_id from metadata
-- ---------------------------------------------------------------------------
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, role, school_id)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.email,
    'teacher',
    nullif(trim(coalesce(new.raw_user_meta_data->>'school_id', '')), '')
  );
  return new;
end;
$$;

-- ============================================================================
-- AFTER RUNNING THIS:
-- Sign up from the portal — school is now set from the signup form.
-- Then promote yourself to org_admin:
--
--   update profiles set role = 'org_admin'
--   where id = (select id from auth.users where email = 'your@email.com');
-- ============================================================================
