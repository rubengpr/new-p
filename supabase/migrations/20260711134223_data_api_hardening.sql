alter table public.run_steps
  add constraint run_steps_id_run_id_key unique (id, run_id);
alter table public.run_steps
  drop constraint run_steps_parent_step_id_fkey;
alter table public.run_steps
  add constraint run_steps_parent_same_run_fkey
  foreign key (parent_step_id, run_id)
  references public.run_steps (id, run_id)
  on delete set null (parent_step_id);

drop index public.run_steps_parent_step_id_idx;
create index run_steps_parent_run_idx
  on public.run_steps (parent_step_id, run_id);

drop policy "runs_insert_own_member" on public.runs;
create policy "runs_insert_own_member"
  on public.runs for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and farm_id = '00000000-0000-4000-8000-000000000001'::uuid
    and status = 'running'
    and final_decision is null
    and completed_at is null
    and latency_ms is null
    and estimated_cost is null
    and exists (
      select 1 from public.farm_members
      where farm_members.farm_id = runs.farm_id
        and farm_members.user_id = (select auth.uid())
    )
    and (
      parcel_id is null
      or exists (
        select 1 from public.parcels
        where parcels.id = runs.parcel_id
          and parcels.farm_id = runs.farm_id
      )
    )
  );

drop policy "run_steps_insert_own_run" on public.run_steps;
create policy "run_steps_insert_own_run"
  on public.run_steps for insert to authenticated
  with check (
    status in ('pending', 'running')
    and output = '{}'::jsonb
    and evidence = '[]'::jsonb
    and latency_ms is null
    and estimated_cost is null
    and completed_at is null
    and exists (
      select 1 from public.runs
      where runs.id = run_steps.run_id
        and runs.user_id = (select auth.uid())
    )
  );

drop policy "actions_insert_own_run" on public.actions;
create policy "actions_insert_own_run"
  on public.actions for insert to authenticated
  with check (
    (notification_recipient is null
      or notification_recipient = ((select auth.jwt()) ->> 'email'))
    and (notified_at is null or notification_recipient is not null)
    and exists (
      select 1 from public.runs
      where runs.id = actions.run_id
        and runs.user_id = (select auth.uid())
        and runs.farm_id = (
          select parcels.farm_id
          from public.parcels
          where parcels.id = actions.parcel_id
        )
    )
  );

drop policy "actions_update_own_run" on public.actions;
create policy "actions_update_own_run"
  on public.actions for update to authenticated
  using (
    exists (
      select 1 from public.runs
      where runs.id = actions.run_id
        and runs.user_id = (select auth.uid())
    )
  )
  with check (
    (notification_recipient is null
      or notification_recipient = ((select auth.jwt()) ->> 'email'))
    and (notified_at is null or notification_recipient is not null)
    and exists (
      select 1 from public.runs
      where runs.id = actions.run_id
        and runs.user_id = (select auth.uid())
        and runs.farm_id = (
          select parcels.farm_id
          from public.parcels
          where parcels.id = actions.parcel_id
        )
    )
  );
