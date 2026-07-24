-- ============================================================================
-- KESI Portal — Migration 003
-- School self-selection on signup + anonymous school list read
-- ============================================================================
-- HOW TO USE: Supabase dashboard → SQL Editor → New query → paste and Run.
-- Safe to run after migration_002.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Allow the signup form to load the campus list before the user is
--    authenticated. Schools data is not sensitive (just campus names/towns).
-- ---------------------------------------------------------------------------
drop policy if exists "schools_select_anon" on schools;
create policy "schools_select_anon" on schools
  for select to anon using (true);

-- ---------------------------------------------------------------------------
-- 2. Update the new-user trigger to copy school_id from signup metadata
--    into the profiles row, so users don't need an admin to assign them.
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
    -- nullif so an empty string stays NULL rather than a broken FK reference
    nullif(trim(coalesce(new.raw_user_meta_data->>'school_id', '')), '')
  );
  return new;
end;
$$;

-- ============================================================================
-- NEXT STEPS
-- ============================================================================
-- If you haven't signed up your org-admin account yet:
--
-- 1. Make sure your email is in the whitelist (migration_002 adds this table):
--
--    insert into teacher_whitelist (email, note)
--    values ('you@example.com', 'org admin');
--
-- 2. Sign up from the portal. Your campus will now be pre-set from the form.
--
-- 3. Promote yourself to org_admin:
--
--    update profiles set role = 'org_admin'
--    where id = (select id from auth.users where email = 'you@example.com');
-- ============================================================================
