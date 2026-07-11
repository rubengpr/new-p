create index evaluations_run_id_idx on public.evaluations (run_id);
create index runs_parcel_id_idx on public.runs (parcel_id);

drop policy "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check (
    (select auth.uid()) = id
    and email = ((select auth.jwt()) ->> 'email')
  );

drop policy "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and email = ((select auth.jwt()) ->> 'email')
  );
