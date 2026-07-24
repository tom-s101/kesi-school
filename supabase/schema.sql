-- ============================================================================
-- KESI Portal — database schema, security rules, and starter data
-- ============================================================================
-- HOW TO USE: Supabase dashboard → SQL Editor → New query → paste this whole
-- file → Run. It's safe to run once on a brand-new project. See README.md
-- for the full setup walkthrough.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ============================================================================
-- ENUMS
-- ============================================================================
create type user_role as enum ('org_admin', 'school_admin', 'teacher');
create type attendance_status as enum ('present', 'late', 'absent');
create type subject_cluster as enum ('clusterA', 'clusterB');

-- ============================================================================
-- TABLES
-- ============================================================================

create table schools (
  id text primary key,
  name text not null,
  town text not null,
  level text not null,
  created_at timestamptz not null default now()
);

-- One row per signed-in user. Created automatically by a trigger below
-- whenever someone signs up — never insert into this table directly.
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  role user_role not null default 'teacher',
  school_id text references schools(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Global reference list — same learning areas across every campus.
create table subjects (
  id text primary key,
  name text not null,
  cluster subject_cluster not null
);

create table sections (
  id uuid primary key default gen_random_uuid(),
  school_id text not null references schools(id) on delete cascade,
  grade_level text not null,
  name text not null,
  adviser_profile_id uuid references profiles(id) on delete set null,
  school_year text not null default '2026-2027',
  created_at timestamptz not null default now()
);

create table students (
  id uuid primary key default gen_random_uuid(),
  school_id text not null references schools(id) on delete cascade,
  lrn text not null unique,
  full_name text not null,
  birthdate date,
  guardian_name text,
  created_at timestamptz not null default now()
);

-- Links a learner to a section for a given school year. All attendance
-- and grade records hang off this, so a learner's history survives even
-- if they move sections next year.
create table enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  section_id uuid not null references sections(id) on delete cascade,
  school_year text not null default '2026-2027',
  created_at timestamptz not null default now(),
  unique (student_id, section_id, school_year)
);

create table attendance (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references enrollments(id) on delete cascade,
  date date not null default current_date,
  status attendance_status not null default 'present',
  marked_by uuid references profiles(id),
  updated_at timestamptz not null default now(),
  unique (enrollment_id, date)
);

-- Numeric scores (Grades 2-12 under DepEd Order 015 s.2026). Raw + highest
-- possible score (hps) are stored per component so the percentage/weighted
-- computation always happens from source numbers, never a stored grade.
create table scores (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references enrollments(id) on delete cascade,
  subject_id text not null references subjects(id),
  quarter text not null default 'Q1',
  ww_raw numeric not null default 0,
  ww_hps numeric not null default 0,
  pt_raw numeric not null default 0,
  pt_hps numeric not null default 0,
  ex_st1_raw numeric not null default 0,
  ex_st1_hps numeric not null default 0,
  ex_st2_raw numeric not null default 0,
  ex_st2_hps numeric not null default 0,
  ex_te_raw numeric not null default 0,
  ex_te_hps numeric not null default 0,
  updated_by uuid references profiles(id),
  updated_at timestamptz not null default now(),
  unique (enrollment_id, subject_id, quarter)
);

-- Descriptive ratings for Grade 1 (and Kinder/Grades 2-3 as DepEd's
-- rollout expands) under the same DepEd Order.
create table ratings (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references enrollments(id) on delete cascade,
  subject_id text not null references subjects(id),
  quarter text not null default 'Q1',
  code text not null default 'B',
  updated_by uuid references profiles(id),
  updated_at timestamptz not null default now(),
  unique (enrollment_id, subject_id, quarter)
);

-- ============================================================================
-- AUTO-CREATE A PROFILE ROW WHENEVER SOMEONE SIGNS UP
-- ============================================================================
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.email, 'teacher');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ============================================================================
-- HELPER FUNCTIONS FOR ROW-LEVEL SECURITY
-- (security definer = runs with elevated rights just for this lookup, so
-- policies can check the caller's own role/school without recursive RLS)
-- ============================================================================
create or replace function auth_role() returns user_role
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid();
$$;

create or replace function auth_school_id() returns text
language sql stable security definer set search_path = public as $$
  select school_id from profiles where id = auth.uid();
$$;

-- True if the current user may see/edit this section: org admin (any
-- school), school admin (their own school), or the teacher who advises it.
create or replace function can_access_section(sec_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select
    auth_role() = 'org_admin'
    or exists (
      select 1 from sections s
      where s.id = sec_id
        and (
          (auth_role() = 'school_admin' and s.school_id = auth_school_id())
          or s.adviser_profile_id = auth.uid()
        )
    );
$$;

create or replace function can_access_enrollment(enr_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select can_access_section(section_id) from enrollments where id = enr_id;
$$;

-- ============================================================================
-- ENABLE ROW-LEVEL SECURITY
-- ============================================================================
alter table schools enable row level security;
alter table profiles enable row level security;
alter table subjects enable row level security;
alter table sections enable row level security;
alter table students enable row level security;
alter table enrollments enable row level security;
alter table attendance enable row level security;
alter table scores enable row level security;
alter table ratings enable row level security;

-- ---- schools: everyone signed in can read; only org admins manage ----
create policy "schools_select" on schools for select to authenticated using (true);
create policy "schools_write" on schools for all to authenticated
  using (auth_role() = 'org_admin') with check (auth_role() = 'org_admin');

-- ---- subjects: everyone signed in can read; only org admins manage ----
create policy "subjects_select" on subjects for select to authenticated using (true);
create policy "subjects_write" on subjects for all to authenticated
  using (auth_role() = 'org_admin') with check (auth_role() = 'org_admin');

-- ---- profiles ----
create policy "profiles_select_own_or_admin" on profiles for select to authenticated using (
  id = auth.uid()
  or auth_role() = 'org_admin'
  or (auth_role() = 'school_admin' and (school_id = auth_school_id() or school_id is null))
);
create policy "profiles_update" on profiles for update to authenticated
  using (
    id = auth.uid()
    or auth_role() = 'org_admin'
    or (auth_role() = 'school_admin' and (school_id = auth_school_id() or school_id is null))
  )
  with check (
    id = auth.uid()
    or auth_role() = 'org_admin'
    or (auth_role() = 'school_admin' and school_id = auth_school_id())
  );

-- RLS is row-level only, so the policy above can't by itself stop someone
-- from editing their OWN row's role/school_id (it has to allow self-updates
-- so people can change their display name). This trigger adds the missing
-- column-level rule: only an org admin, or a school admin acting within
-- their own campus, may change anyone's role or school assignment —
-- including their own.
create or replace function protect_profile_role_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() is null when this runs outside the app's authenticated
  -- client context — e.g. the Supabase SQL Editor, a migration, or the
  -- service role. That's exactly how the README's bootstrap step (making
  -- your first account an org admin) works, so it's intentionally left
  -- unrestricted here.
  if auth.uid() is null then
    return new;
  end if;

  if (new.role is distinct from old.role) or (new.school_id is distinct from old.school_id) then
    if auth_role() = 'org_admin' then
      return new;
    elsif auth_role() = 'school_admin' then
      if new.role = 'org_admin' then
        raise exception 'school_admin cannot grant org_admin role';
      end if;
      if not (old.school_id = auth_school_id() or old.school_id is null) then
        raise exception 'school_admin can only manage staff already unassigned or within their own school';
      end if;
      if new.school_id is distinct from auth_school_id() then
        raise exception 'school_admin can only assign staff to their own school';
      end if;
      return new;
    else
      raise exception 'only an admin can change role or school assignment';
    end if;
  end if;
  return new;
end;
$$;

create trigger protect_profile_role_change_trigger
  before update on profiles
  for each row execute function protect_profile_role_change();

-- ---- sections ----
create policy "sections_select" on sections for select to authenticated
  using (can_access_section(id));
create policy "sections_write" on sections for all to authenticated
  using (auth_role() = 'org_admin' or (auth_role() = 'school_admin' and school_id = auth_school_id()))
  with check (auth_role() = 'org_admin' or (auth_role() = 'school_admin' and school_id = auth_school_id()));

-- ---- students ----
create policy "students_select" on students for select to authenticated using (
  auth_role() = 'org_admin'
  or (auth_role() = 'school_admin' and school_id = auth_school_id())
  or exists (
    select 1 from enrollments e where e.student_id = students.id and can_access_section(e.section_id)
  )
);
create policy "students_write" on students for all to authenticated
  using (auth_role() = 'org_admin' or school_id = auth_school_id())
  with check (auth_role() = 'org_admin' or school_id = auth_school_id());

-- ---- enrollments ----
create policy "enrollments_select" on enrollments for select to authenticated
  using (can_access_section(section_id));
create policy "enrollments_write" on enrollments for all to authenticated
  using (can_access_section(section_id)) with check (can_access_section(section_id));

-- ---- attendance / scores / ratings: same rule shape ----
create policy "attendance_all" on attendance for all to authenticated
  using (can_access_enrollment(enrollment_id)) with check (can_access_enrollment(enrollment_id));
create policy "scores_all" on scores for all to authenticated
  using (can_access_enrollment(enrollment_id)) with check (can_access_enrollment(enrollment_id));
create policy "ratings_all" on ratings for all to authenticated
  using (can_access_enrollment(enrollment_id)) with check (can_access_enrollment(enrollment_id));

-- ============================================================================
-- STARTER DATA — the six campuses and the standard subject list.
-- Safe to edit or delete afterward from the Table Editor or the admin screens.
-- ============================================================================
insert into schools (id, name, town, level) values
  ('agbalite',   'Katutubo Excel School – Agbalite',   'San Jose',    'Elementary'),
  ('mamburao',   'Katutubo Excel School – Mamburao',   'Mamburao',    'Elementary'),
  ('sablayan',   'Katutubo Excel School – Sablayan',   'Sablayan',    'Elementary'),
  ('rizal',      'Katutubo Excel School – Rizal',      'Rizal',       'Elementary'),
  ('magsaysay',  'Katutubo Excel School – Magsaysay',  'Magsaysay',   'Elementary'),
  ('highschool', 'Katutubo Excel High School',         'San Jose',    'Junior & Senior High')
on conflict (id) do nothing;

insert into subjects (id, name, cluster) values
  ('math',     'Mathematics',           'clusterA'),
  ('science',  'Science',               'clusterA'),
  ('filipino', 'Filipino',              'clusterA'),
  ('english',  'English',               'clusterA'),
  ('ap',       'Araling Panlipunan',    'clusterA'),
  ('mapeh',    'MAPEH',                 'clusterB')
on conflict (id) do nothing;

-- ============================================================================
-- NEXT STEP (do this after running the script above):
-- 1. Sign up for an account from the portal's sign-up screen.
-- 2. Come back here and run ONE line to make that account an org admin —
--    replace the email below with the one you signed up with:
--
--    update profiles set role = 'org_admin'
--    where id = (select id from auth.users where email = 'you@example.com');
--
-- From there, use the in-app "Manage Staff" and "School Setup" screens to
-- add sections, teachers, and students — no more SQL needed.
-- ============================================================================
