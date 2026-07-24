-- ============================================================================
-- KESI Portal — Migration 002
-- Analytics, email whitelist, and WhatsApp score-intake support
-- ============================================================================
-- HOW TO USE: Supabase dashboard → SQL Editor → New query → paste this whole
-- file → Run. Safe to run on your existing project from schema.sql — every
-- statement below is written to skip anything that already exists.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. New columns: gender (analytics), enrollment status (attrition),
--    phone number (WhatsApp bot)
-- ---------------------------------------------------------------------------
alter table students add column if not exists gender text check (gender in ('M', 'F', 'Unspecified'));
alter table enrollments add column if not exists status text not null default 'active'
  check (status in ('active', 'dropped', 'transferred'));
alter table profiles add column if not exists phone_number text unique;

-- A brand-new, untouched score row should mean "nothing assessed yet" —
-- both the web app and the WhatsApp bot always supply the real
-- highest-possible-score explicitly whenever they write actual data, so
-- these defaults change from an assumed maximum (50/30/20/20/40) to 0.
-- This only affects rows nobody has ever written to; it does not alter
-- any existing scores.
alter table scores alter column ww_hps set default 0;
alter table scores alter column pt_hps set default 0;
alter table scores alter column ex_st1_hps set default 0;
alter table scores alter column ex_st2_hps set default 0;
alter table scores alter column ex_te_hps set default 0;

-- LRN is meant to be a unique national identifier — enforce that. Wrapped
-- in a DO block because if you already have duplicate LRNs in test data,
-- a plain ALTER TABLE would fail outright; this way the rest of the
-- migration still completes and just tells you to clean them up first.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'students_lrn_unique') then
    begin
      alter table students add constraint students_lrn_unique unique (lrn);
    exception when unique_violation then
      raise notice 'Skipped adding a uniqueness rule on LRN — you have duplicate LRNs already. Find them with: select lrn, count(*) from students group by lrn having count(*) > 1; then fix them and run: alter table students add constraint students_lrn_unique unique (lrn);';
    end;
  end if;
end $$;

comment on column students.gender is 'Optional, self-reported by school. Used only for aggregate analytics — never shown per-learner outside a school''s own staff.';
comment on column enrollments.status is 'active = still enrolled this school year. dropped/transferred feed the attrition-rate metric.';
comment on column profiles.phone_number is 'E.164 format (e.g. +639171234567). Used to match incoming WhatsApp messages to a teacher account.';

-- ---------------------------------------------------------------------------
-- 2. Email whitelist — only these addresses may ever create an account.
--    Blocks signup at the database level (not just the app UI), so it
--    can't be bypassed by calling the API directly.
-- ---------------------------------------------------------------------------
create table if not exists teacher_whitelist (
  email text primary key,
  note text,
  added_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

alter table teacher_whitelist enable row level security;

drop policy if exists "whitelist_select" on teacher_whitelist;
create policy "whitelist_select" on teacher_whitelist for select to authenticated
  using (auth_role() = 'org_admin');

drop policy if exists "whitelist_write" on teacher_whitelist;
create policy "whitelist_write" on teacher_whitelist for all to authenticated
  using (auth_role() = 'org_admin') with check (auth_role() = 'org_admin');

create or replace function check_email_whitelist() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from teacher_whitelist where lower(email) = lower(new.email)) then
    raise exception 'This email is not authorized for KESI Portal. Ask your administrator to add it under Allowed Emails.';
  end if;
  return new;
end;
$$;

drop trigger if exists check_email_whitelist_trigger on auth.users;
create trigger check_email_whitelist_trigger
  before insert on auth.users
  for each row execute function check_email_whitelist();

-- IMPORTANT — add your own email (and anyone else who should be able to
-- sign up right away) before you try creating your admin account, or the
-- trigger above will reject your own signup:
--
--   insert into teacher_whitelist (email, note) values ('you@example.com', 'org admin');
--
-- After that, add the rest of your teachers' emails the same way, or from
-- the in-app "Allowed Emails" screen once you're signed in as an admin.

-- ---------------------------------------------------------------------------
-- 3. WhatsApp conversation state — tracks where a teacher is mid-conversation
--    with the score-texting bot (e.g. "waiting for Ana's Performance Task
--    score"), so she can reply one short message at a time.
-- ---------------------------------------------------------------------------
create table if not exists whatsapp_sessions (
  phone_number text primary key,
  profile_id uuid references profiles(id) on delete cascade,
  state text not null default 'idle',
  context jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table whatsapp_sessions enable row level security;
-- No client-side policies on purpose: only the server-side WhatsApp webhook
-- function touches this table, using the service role key (which bypasses
-- RLS by design). No app user should read or write it directly.

-- ---------------------------------------------------------------------------
-- 4. Aggregate analytics — safe to expose org-wide
-- ---------------------------------------------------------------------------
-- These are SQL VIEWs, which (unlike the tables underneath them) run with
-- the view owner's privileges rather than the querying user's — so even
-- though every table above is locked down per-school by RLS, a view built
-- from them can deliberately expose read-only, aggregate-only numbers
-- (counts and percentages, never a learner's name or individual grade) to
-- every signed-in teacher and admin, at every campus. That's what lets the
-- Analytics tab show org-wide numbers without punching a hole in the
-- per-school privacy boundaries used everywhere else.

create or replace view v_enrollment_grades as
select
  e.id as enrollment_id,
  e.section_id,
  e.status,
  sec.school_id,
  sec.grade_level,
  sc.subject_id,
  case
    when sec.grade_level in ('K', '1') then null  -- descriptive grading, no numeric average
    else (
      (case when sc.ww_hps > 0 then (sc.ww_raw / sc.ww_hps) * 100 else 0 end) * 0.2
      + (case when sc.pt_hps > 0 then (sc.pt_raw / sc.pt_hps) * 100 else 0 end)
        * (case when subj.cluster = 'clusterB' then 0.6 else 0.5 end)
      + (
          coalesce(
            (
              (case when sc.ex_st1_hps > 0 then (sc.ex_st1_raw / sc.ex_st1_hps) * 100 * 0.3 else 0 end)
              + (case when sc.ex_st2_hps > 0 then (sc.ex_st2_raw / sc.ex_st2_hps) * 100 * 0.3 else 0 end)
              + (case when sc.ex_te_hps > 0 then (sc.ex_te_raw / sc.ex_te_hps) * 100 * 0.4 else 0 end)
            ) / nullif(
              (case when sc.ex_st1_hps > 0 then 0.3 else 0 end)
              + (case when sc.ex_st2_hps > 0 then 0.3 else 0 end)
              + (case when sc.ex_te_hps > 0 then 0.4 else 0 end), 0
            ), 0
          )
        ) * (case when subj.cluster = 'clusterB' then 0.2 else 0.3 end)
    )
  end as weighted_pct
from enrollments e
join sections sec on sec.id = e.section_id
left join scores sc on sc.enrollment_id = e.id
left join subjects subj on subj.id = sc.subject_id;

comment on view v_enrollment_grades is 'Internal building block for analytics views — approximates each learner''s weighted percentage per subject (pre-transmutation). Not granted to client roles directly.';

create or replace view analytics_school_summary as
with per_school_enrollment as (
  select
    sec.school_id,
    e.id as enrollment_id,
    e.status,
    st.gender,
    avg(veg.weighted_pct) as learner_avg_pct
  from enrollments e
  join sections sec on sec.id = e.section_id
  join students st on st.id = e.student_id
  left join v_enrollment_grades veg on veg.enrollment_id = e.id and veg.weighted_pct is not null
  group by sec.school_id, e.id, e.status, st.gender
),
attendance_rates as (
  select
    sec.school_id,
    count(*) filter (where a.status in ('present', 'late')) as present_marks,
    count(*) as total_marks
  from attendance a
  join enrollments e on e.id = a.enrollment_id
  join sections sec on sec.id = e.section_id
  group by sec.school_id
)
select
  s.id as school_id,
  s.name as school_name,
  s.town,
  s.level,
  count(distinct pse.enrollment_id) filter (where pse.status = 'active') as active_learners,
  count(distinct pse.enrollment_id) filter (where pse.status <> 'active') as inactive_learners,
  round(
    100.0 * count(distinct pse.enrollment_id) filter (where pse.status <> 'active')
    / nullif(count(distinct pse.enrollment_id), 0), 1
  ) as attrition_rate_pct,
  count(distinct pse.enrollment_id) filter (where pse.gender = 'M' and pse.status = 'active') as male_count,
  count(distinct pse.enrollment_id) filter (where pse.gender = 'F' and pse.status = 'active') as female_count,
  count(distinct pse.enrollment_id) filter (where (pse.gender is null or pse.gender = 'Unspecified') and pse.status = 'active') as unspecified_gender_count,
  count(distinct pse.enrollment_id) filter (where pse.learner_avg_pct is not null and pse.status = 'active') as numerically_graded_learners,
  round(
    100.0 * count(distinct pse.enrollment_id) filter (where pse.learner_avg_pct >= 75 and pse.status = 'active')
    / nullif(count(distinct pse.enrollment_id) filter (where pse.learner_avg_pct is not null and pse.status = 'active'), 0), 1
  ) as passing_rate_pct,
  count(distinct pse.enrollment_id) filter (where pse.learner_avg_pct < 75 and pse.status = 'active') as at_risk_learners,
  round(100.0 * ar.present_marks / nullif(ar.total_marks, 0), 1) as attendance_rate_pct,
  (select count(*) from sections sec2 where sec2.school_id = s.id) as section_count,
  (select count(*) from profiles p where p.school_id = s.id and p.role = 'teacher') as teacher_count
from schools s
left join per_school_enrollment pse on pse.school_id = s.id
left join attendance_rates ar on ar.school_id = s.id
group by s.id, s.name, s.town, s.level, ar.present_marks, ar.total_marks;

create or replace view analytics_org_summary as
select
  sum(active_learners) as active_learners,
  sum(inactive_learners) as inactive_learners,
  round(100.0 * sum(inactive_learners) / nullif(sum(active_learners) + sum(inactive_learners), 0), 1) as attrition_rate_pct,
  sum(male_count) as male_count,
  sum(female_count) as female_count,
  sum(unspecified_gender_count) as unspecified_gender_count,
  round(100.0 * sum(numerically_graded_learners * passing_rate_pct / 100.0) / nullif(sum(numerically_graded_learners), 0), 1) as passing_rate_pct,
  sum(at_risk_learners) as at_risk_learners,
  round(avg(attendance_rate_pct), 1) as attendance_rate_pct,
  sum(section_count) as section_count,
  sum(teacher_count) as teacher_count,
  count(*) as school_count
from analytics_school_summary;

-- Grant read access on the AGGREGATE views only (never the underlying
-- tables) to every signed-in user, regardless of role or school.
grant select on analytics_school_summary to authenticated;
grant select on analytics_org_summary to authenticated;
