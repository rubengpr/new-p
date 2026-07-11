create extension if not exists pgcrypto with schema extensions;

create type public.member_role as enum ('technician');
create type public.decision as enum ('regar', 'esperar', 'no_regar', 'escalar');
create type public.run_status as enum ('pending', 'running', 'completed', 'failed');
create type public.step_status as enum ('pending', 'running', 'completed', 'failed');
create type public.action_status as enum ('pending', 'completed', 'failed');
create type public.agent_name as enum (
  'farm_manager',
  'parcel_analyst',
  'weather_analyst',
  'irrigation_specialist',
  'operations_agent'
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  name text not null check (char_length(name) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.farms (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null check (char_length(name) between 1 and 120),
  location text not null check (char_length(location) between 1 and 200),
  created_at timestamptz not null default now()
);

create table public.farm_members (
  farm_id uuid not null references public.farms (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null default 'technician',
  created_at timestamptz not null default now(),
  primary key (farm_id, user_id)
);

create index farm_members_user_id_idx on public.farm_members (user_id, farm_id);

create table public.parcels (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  crop text not null check (char_length(crop) between 1 and 120),
  moisture numeric(5, 2) check (moisture between 0 and 100),
  previous_moisture numeric(5, 2) check (previous_moisture between 0 and 100),
  previous_reading_at timestamptz,
  minimum_moisture numeric(5, 2) not null check (minimum_moisture between 0 and 100),
  maximum_moisture numeric(5, 2) not null check (maximum_moisture between 0 and 100),
  last_irrigated_at timestamptz,
  forecast_rain_mm numeric(7, 2) check (forecast_rain_mm >= 0),
  forecast_temperature_c numeric(5, 2),
  updated_at timestamptz not null default now(),
  unique (farm_id, name),
  check (minimum_moisture <= maximum_moisture),
  check (previous_moisture is null or previous_reading_at is not null)
);

create index parcels_farm_id_idx on public.parcels (farm_id);

create table public.runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete restrict,
  farm_id uuid not null references public.farms (id) on delete restrict,
  parcel_id uuid references public.parcels (id) on delete restrict,
  request text not null check (char_length(request) between 1 and 2000),
  plan jsonb not null default '[]'::jsonb check (jsonb_typeof(plan) = 'array'),
  status public.run_status not null default 'pending',
  final_decision public.decision,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  latency_ms integer check (latency_ms >= 0),
  estimated_cost numeric(12, 6) check (estimated_cost >= 0),
  created_at timestamptz not null default now(),
  check ((status in ('completed', 'failed')) or completed_at is null)
);

create index runs_user_id_started_at_idx on public.runs (user_id, started_at desc);
create index runs_farm_id_started_at_idx on public.runs (farm_id, started_at desc);

create table public.run_steps (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.runs (id) on delete cascade,
  agent public.agent_name not null,
  parent_step_id uuid references public.run_steps (id) on delete set null,
  input jsonb not null default '{}'::jsonb check (jsonb_typeof(input) = 'object'),
  output jsonb not null default '{}'::jsonb check (jsonb_typeof(output) = 'object'),
  evidence jsonb not null default '[]'::jsonb check (jsonb_typeof(evidence) = 'array'),
  status public.step_status not null default 'pending',
  latency_ms integer check (latency_ms >= 0),
  estimated_cost numeric(12, 6) check (estimated_cost >= 0),
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index run_steps_run_id_created_at_idx on public.run_steps (run_id, created_at);
create index run_steps_parent_step_id_idx on public.run_steps (parent_step_id);

create table public.actions (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.runs (id) on delete cascade,
  parcel_id uuid not null references public.parcels (id) on delete restrict,
  type public.decision not null,
  status public.action_status not null default 'pending',
  explanation text not null check (char_length(explanation) between 1 and 4000),
  confidence numeric(4, 3) check (confidence between 0 and 1),
  scheduled_for timestamptz,
  notification_recipient text,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (run_id, parcel_id)
);

create index actions_parcel_id_created_at_idx on public.actions (parcel_id, created_at desc);

create table public.evaluations (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete cascade,
  run_id uuid references public.runs (id) on delete set null,
  definition_key text not null check (char_length(definition_key) between 1 and 100),
  name text not null check (char_length(name) between 1 and 200),
  input jsonb not null check (jsonb_typeof(input) = 'object'),
  expected_decision public.decision not null,
  actual_decision public.decision,
  passed boolean not null default false,
  version text not null check (char_length(version) between 1 and 80),
  created_at timestamptz not null default now()
);

create unique index evaluations_definition_idx
  on public.evaluations (definition_key)
  where user_id is null;
create unique index evaluations_user_result_idx
  on public.evaluations (definition_key, user_id, version)
  where user_id is not null;
create index evaluations_farm_id_created_at_idx on public.evaluations (farm_id, created_at desc);
create index evaluations_user_id_idx on public.evaluations (user_id) where user_id is not null;

alter table public.profiles enable row level security;
alter table public.farms enable row level security;
alter table public.farm_members enable row level security;
alter table public.parcels enable row level security;
alter table public.runs enable row level security;
alter table public.run_steps enable row level security;
alter table public.actions enable row level security;
alter table public.evaluations enable row level security;

create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check (
    (select auth.uid()) = id
    and email = (select auth.jwt() ->> 'email')
  );
create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and email = (select auth.jwt() ->> 'email')
  );

create policy "farm_members_select_own"
  on public.farm_members for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "farm_members_insert_shared_own"
  on public.farm_members for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and farm_id = '00000000-0000-4000-8000-000000000001'::uuid
  );

create policy "farms_select_member"
  on public.farms for select to authenticated
  using (
    exists (
      select 1 from public.farm_members
      where farm_members.farm_id = farms.id
        and farm_members.user_id = (select auth.uid())
    )
  );

create policy "parcels_select_member"
  on public.parcels for select to authenticated
  using (
    exists (
      select 1 from public.farm_members
      where farm_members.farm_id = parcels.farm_id
        and farm_members.user_id = (select auth.uid())
    )
  );

create policy "runs_select_own_member"
  on public.runs for select to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.farm_members
      where farm_members.farm_id = runs.farm_id
        and farm_members.user_id = (select auth.uid())
    )
  );
create policy "runs_insert_own_member"
  on public.runs for insert to authenticated
  with check (
    user_id = (select auth.uid())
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
create policy "runs_update_own_member"
  on public.runs for update to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.farm_members
      where farm_members.farm_id = runs.farm_id
        and farm_members.user_id = (select auth.uid())
    )
  )
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.farm_members
      where farm_members.farm_id = runs.farm_id
        and farm_members.user_id = (select auth.uid())
    )
  );

create policy "run_steps_select_own_run"
  on public.run_steps for select to authenticated
  using (
    exists (
      select 1 from public.runs
      where runs.id = run_steps.run_id
        and runs.user_id = (select auth.uid())
    )
  );
create policy "run_steps_insert_own_run"
  on public.run_steps for insert to authenticated
  with check (
    exists (
      select 1 from public.runs
      where runs.id = run_steps.run_id
        and runs.user_id = (select auth.uid())
    )
  );
create policy "run_steps_update_own_run"
  on public.run_steps for update to authenticated
  using (
    exists (
      select 1 from public.runs
      where runs.id = run_steps.run_id
        and runs.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.runs
      where runs.id = run_steps.run_id
        and runs.user_id = (select auth.uid())
    )
  );

create policy "actions_select_own_run"
  on public.actions for select to authenticated
  using (
    exists (
      select 1 from public.runs
      where runs.id = actions.run_id
        and runs.user_id = (select auth.uid())
    )
  );
create policy "actions_insert_own_run"
  on public.actions for insert to authenticated
  with check (
    exists (
      select 1 from public.runs
      where runs.id = actions.run_id
        and runs.user_id = (select auth.uid())
        and runs.farm_id = (select parcels.farm_id from public.parcels where parcels.id = actions.parcel_id)
    )
  );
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
    exists (
      select 1 from public.runs
      where runs.id = actions.run_id
        and runs.user_id = (select auth.uid())
        and runs.farm_id = (select parcels.farm_id from public.parcels where parcels.id = actions.parcel_id)
    )
  );

create policy "evaluations_select_member"
  on public.evaluations for select to authenticated
  using (
    (user_id is null or user_id = (select auth.uid()))
    and exists (
      select 1 from public.farm_members
      where farm_members.farm_id = evaluations.farm_id
        and farm_members.user_id = (select auth.uid())
    )
  );
create policy "evaluations_insert_own_member"
  on public.evaluations for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.farm_members
      where farm_members.farm_id = evaluations.farm_id
        and farm_members.user_id = (select auth.uid())
    )
  );
create policy "evaluations_update_own_member"
  on public.evaluations for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create function public.ensure_shared_farm_membership(p_name text)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text := auth.jwt() ->> 'email';
  v_name text := nullif(btrim(p_name), '');
  v_farm_id constant uuid := '00000000-0000-4000-8000-000000000001'::uuid;
begin
  if v_user_id is null then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;

  if v_email is null or char_length(v_email) > 320 then
    raise exception 'Invalid authenticated email' using errcode = '22023';
  end if;

  if v_name is null or char_length(v_name) > 120 then
    raise exception 'Invalid profile name' using errcode = '22023';
  end if;

  insert into public.profiles (id, email, name)
  values (v_user_id, v_email, v_name)
  on conflict (id) do update
    set email = excluded.email,
        name = excluded.name,
        updated_at = now();

  insert into public.farm_members (farm_id, user_id)
  values (v_farm_id, v_user_id)
  on conflict (farm_id, user_id) do nothing;

  return v_farm_id;
end;
$$;

create function public.create_run(
  p_request text,
  p_plan jsonb default '[]'::jsonb,
  p_steps jsonb default '[]'::jsonb,
  p_parcel_id uuid default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_farm_id constant uuid := '00000000-0000-4000-8000-000000000001'::uuid;
  v_run_id uuid;
  v_step jsonb;
begin
  if v_user_id is null then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.farm_members
    where farm_id = v_farm_id and user_id = v_user_id
  ) then
    raise exception 'Farm membership required' using errcode = '42501';
  end if;

  if nullif(btrim(p_request), '') is null or char_length(p_request) > 2000 then
    raise exception 'Invalid request' using errcode = '22023';
  end if;

  if jsonb_typeof(coalesce(p_plan, '[]'::jsonb)) <> 'array'
     or jsonb_typeof(coalesce(p_steps, '[]'::jsonb)) <> 'array' then
    raise exception 'Plan and steps must be arrays' using errcode = '22023';
  end if;

  if p_parcel_id is not null and not exists (
    select 1 from public.parcels where id = p_parcel_id and farm_id = v_farm_id
  ) then
    raise exception 'Parcel not found' using errcode = '22023';
  end if;

  insert into public.runs (user_id, farm_id, parcel_id, request, plan, status)
  values (v_user_id, v_farm_id, p_parcel_id, btrim(p_request), coalesce(p_plan, '[]'::jsonb), 'running')
  returning id into v_run_id;

  for v_step in select value from jsonb_array_elements(coalesce(p_steps, '[]'::jsonb))
  loop
    insert into public.run_steps (run_id, agent, input, status, started_at)
    values (
      v_run_id,
      (v_step ->> 'agent')::public.agent_name,
      coalesce(v_step -> 'input', '{}'::jsonb),
      'pending',
      null
    );
  end loop;

  return v_run_id;
end;
$$;

create function public.add_run_step(
  p_run_id uuid,
  p_agent public.agent_name,
  p_input jsonb default '{}'::jsonb,
  p_parent_step_id uuid default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_step_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.runs where id = p_run_id and user_id = auth.uid()
  ) then
    raise exception 'Run not found' using errcode = '22023';
  end if;

  if jsonb_typeof(coalesce(p_input, '{}'::jsonb)) <> 'object' then
    raise exception 'Input must be an object' using errcode = '22023';
  end if;

  if p_parent_step_id is not null and not exists (
    select 1 from public.run_steps where id = p_parent_step_id and run_id = p_run_id
  ) then
    raise exception 'Parent step not found' using errcode = '22023';
  end if;

  insert into public.run_steps (run_id, agent, parent_step_id, input, status, started_at)
  values (p_run_id, p_agent, p_parent_step_id, coalesce(p_input, '{}'::jsonb), 'running', now())
  returning id into v_step_id;

  return v_step_id;
end;
$$;

create function public.complete_run_step(
  p_step_id uuid,
  p_status public.step_status,
  p_output jsonb default '{}'::jsonb,
  p_evidence jsonb default '[]'::jsonb,
  p_latency_ms integer default null,
  p_estimated_cost numeric default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;

  if jsonb_typeof(coalesce(p_output, '{}'::jsonb)) <> 'object'
     or jsonb_typeof(coalesce(p_evidence, '[]'::jsonb)) <> 'array' then
    raise exception 'Invalid step payload' using errcode = '22023';
  end if;

  update public.run_steps
  set status = p_status,
      output = coalesce(p_output, '{}'::jsonb),
      evidence = coalesce(p_evidence, '[]'::jsonb),
      latency_ms = p_latency_ms,
      estimated_cost = p_estimated_cost,
      completed_at = case when p_status in ('completed', 'failed') then now() else null end
  where id = p_step_id
    and exists (
      select 1 from public.runs
      where runs.id = run_steps.run_id and runs.user_id = auth.uid()
    );

  if not found then
    raise exception 'Step not found' using errcode = '22023';
  end if;
end;
$$;

create function public.complete_run(
  p_run_id uuid,
  p_status public.run_status,
  p_final_decision public.decision,
  p_actions jsonb default '[]'::jsonb,
  p_latency_ms integer default null,
  p_estimated_cost numeric default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_farm_id uuid;
  v_email text;
  v_action jsonb;
  v_parcel_id uuid;
begin
  if v_user_id is null then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;

  if p_status not in ('completed', 'failed') then
    raise exception 'Run must finish as completed or failed' using errcode = '22023';
  end if;

  if jsonb_typeof(coalesce(p_actions, '[]'::jsonb)) <> 'array' then
    raise exception 'Actions must be an array' using errcode = '22023';
  end if;

  select farm_id into v_farm_id
  from public.runs
  where id = p_run_id and user_id = v_user_id
  for update;

  if v_farm_id is null then
    raise exception 'Run not found' using errcode = '22023';
  end if;

  select email into v_email from public.profiles where id = v_user_id;

  update public.runs
  set status = p_status,
      final_decision = p_final_decision,
      completed_at = now(),
      latency_ms = p_latency_ms,
      estimated_cost = p_estimated_cost
  where id = p_run_id;

  for v_action in select value from jsonb_array_elements(coalesce(p_actions, '[]'::jsonb))
  loop
    v_parcel_id := (v_action ->> 'parcel_id')::uuid;

    if not exists (
      select 1 from public.parcels where id = v_parcel_id and farm_id = v_farm_id
    ) then
      raise exception 'Action parcel not found' using errcode = '22023';
    end if;

    insert into public.actions (
      run_id,
      parcel_id,
      type,
      status,
      explanation,
      confidence,
      scheduled_for,
      notification_recipient,
      notified_at
    ) values (
      p_run_id,
      v_parcel_id,
      (v_action ->> 'type')::public.decision,
      coalesce((v_action ->> 'status')::public.action_status, 'pending'),
      v_action ->> 'explanation',
      (v_action ->> 'confidence')::numeric,
      (v_action ->> 'scheduled_for')::timestamptz,
      case when coalesce((v_action ->> 'notify')::boolean, false) then v_email else null end,
      case when coalesce((v_action ->> 'notified')::boolean, false) then now() else null end
    )
    on conflict (run_id, parcel_id) do update
      set type = excluded.type,
          status = excluded.status,
          explanation = excluded.explanation,
          confidence = excluded.confidence,
          scheduled_for = excluded.scheduled_for,
          notification_recipient = excluded.notification_recipient,
          notified_at = excluded.notified_at,
          updated_at = now();
  end loop;
end;
$$;

create function public.record_evaluation(
  p_definition_key text,
  p_actual_decision public.decision,
  p_version text,
  p_run_id uuid default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_definition public.evaluations%rowtype;
  v_id uuid;
begin
  if v_user_id is null then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;

  select * into v_definition
  from public.evaluations
  where definition_key = p_definition_key and user_id is null;

  if not found then
    raise exception 'Evaluation not found' using errcode = '22023';
  end if;

  if p_run_id is not null and not exists (
    select 1 from public.runs where id = p_run_id and user_id = v_user_id
  ) then
    raise exception 'Run not found' using errcode = '22023';
  end if;

  insert into public.evaluations (
    farm_id, user_id, run_id, definition_key, name, input,
    expected_decision, actual_decision, passed, version
  ) values (
    v_definition.farm_id, v_user_id, p_run_id, v_definition.definition_key,
    v_definition.name, v_definition.input, v_definition.expected_decision,
    p_actual_decision, v_definition.expected_decision = p_actual_decision, btrim(p_version)
  )
  on conflict (definition_key, user_id, version) where user_id is not null
  do update set
    run_id = excluded.run_id,
    actual_decision = excluded.actual_decision,
    passed = excluded.passed,
    created_at = now()
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant select, insert on table public.profiles to authenticated;
grant update (email, name, updated_at) on table public.profiles to authenticated;
grant select on table public.farms to authenticated;
grant select, insert on table public.farm_members to authenticated;
grant select on table public.parcels to authenticated;
grant select, insert on table public.runs to authenticated;
grant update (status, final_decision, completed_at, latency_ms, estimated_cost) on table public.runs to authenticated;
grant select, insert on table public.run_steps to authenticated;
grant update (status, output, evidence, latency_ms, estimated_cost, completed_at) on table public.run_steps to authenticated;
grant select, insert on table public.actions to authenticated;
grant update (
  type, status, explanation, confidence, scheduled_for,
  notification_recipient, notified_at, updated_at
) on table public.actions to authenticated;
grant select, insert on table public.evaluations to authenticated;
grant update (run_id, actual_decision, passed, created_at) on table public.evaluations to authenticated;

grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

grant execute on function public.ensure_shared_farm_membership(text) to authenticated;
grant execute on function public.create_run(text, jsonb, jsonb, uuid) to authenticated;
grant execute on function public.add_run_step(uuid, public.agent_name, jsonb, uuid) to authenticated;
grant execute on function public.complete_run_step(uuid, public.step_status, jsonb, jsonb, integer, numeric) to authenticated;
grant execute on function public.complete_run(uuid, public.run_status, public.decision, jsonb, integer, numeric) to authenticated;
grant execute on function public.record_evaluation(text, public.decision, text, uuid) to authenticated;

alter default privileges for role postgres in schema public
  revoke select, insert, update, delete on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke usage, select on sequences from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke execute on functions from public, anon, authenticated, service_role;

insert into public.farms (id, slug, name, location)
values (
  '00000000-0000-4000-8000-000000000001',
  'almond-demo',
  'Explotación Almond',
  'Lleida, Cataluña'
);

insert into public.parcels (
  id, farm_id, name, crop, moisture, previous_moisture, previous_reading_at,
  minimum_moisture, maximum_moisture, last_irrigated_at,
  forecast_rain_mm, forecast_temperature_c, updated_at
) values
  (
    '00000000-0000-4000-8000-000000000011',
    '00000000-0000-4000-8000-000000000001',
    'Parcela Norte', 'tomate', 18, 20, now() - interval '2 hours',
    25, 38, now() - interval '2 days', 0, 29, now()
  ),
  (
    '00000000-0000-4000-8000-000000000012',
    '00000000-0000-4000-8000-000000000001',
    'Parcela Sur', 'maíz', 21, 23, now() - interval '2 hours',
    24, 38, now() - interval '1 day', 12, 25, now()
  ),
  (
    '00000000-0000-4000-8000-000000000013',
    '00000000-0000-4000-8000-000000000001',
    'Parcela Este', 'trigo', 31, 30, now() - interval '2 hours',
    25, 38, now() - interval '3 days', 1, 24, now()
  ),
  (
    '00000000-0000-4000-8000-000000000014',
    '00000000-0000-4000-8000-000000000001',
    'Parcela Oeste', 'tomate', 0, 29, now() - interval '10 minutes',
    25, 38, now() - interval '2 days', 0, 28, now()
  );

insert into public.evaluations (
  id, farm_id, definition_key, name, input, expected_decision, version
) values
  (
    '00000000-0000-4000-8000-000000000101',
    '00000000-0000-4000-8000-000000000001',
    'clear_deficit', 'Déficit claro',
    '{"moisture":18,"minimumMoisture":25,"forecastRainMm":0}'::jsonb,
    'regar', '1.0.0'
  ),
  (
    '00000000-0000-4000-8000-000000000102',
    '00000000-0000-4000-8000-000000000001',
    'rain_delay', 'Déficit con lluvia próxima',
    '{"moisture":21,"minimumMoisture":24,"forecastRainMm":12}'::jsonb,
    'esperar', '1.0.0'
  ),
  (
    '00000000-0000-4000-8000-000000000103',
    '00000000-0000-4000-8000-000000000001',
    'healthy', 'Humedad saludable',
    '{"moisture":31,"minimumMoisture":25,"maximumMoisture":38}'::jsonb,
    'no_regar', '1.0.0'
  ),
  (
    '00000000-0000-4000-8000-000000000104',
    '00000000-0000-4000-8000-000000000001',
    'sensor_anomaly', 'Salto imposible del sensor',
    '{"moisture":0,"previousMoisture":29,"elapsedMinutes":10}'::jsonb,
    'escalar', '1.0.0'
  ),
  (
    '00000000-0000-4000-8000-000000000105',
    '00000000-0000-4000-8000-000000000001',
    'missing_data', 'Datos incompletos',
    '{"moisture":null,"minimumMoisture":25,"forecastRainMm":0}'::jsonb,
    'escalar', '1.0.0'
  ),
  (
    '00000000-0000-4000-8000-000000000106',
    '00000000-0000-4000-8000-000000000001',
    'summary_routing', 'Resumen sin especialistas innecesarios',
    '{"request":"Resume las alertas ya detectadas","expectedAgents":["operations_agent"]}'::jsonb,
    'no_regar', '1.0.0'
  );
