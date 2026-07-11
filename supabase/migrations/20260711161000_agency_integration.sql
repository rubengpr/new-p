create function public.commit_agency_execution(
  p_run_id uuid,
  p_final_decision public.decision,
  p_steps jsonb default '[]'::jsonb,
  p_actions jsonb default '[]'::jsonb,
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
  v_step jsonb;
  v_action jsonb;
  v_parcel_id uuid;
begin
  if v_user_id is null then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;

  if jsonb_typeof(coalesce(p_steps, '[]'::jsonb)) <> 'array'
     or jsonb_typeof(coalesce(p_actions, '[]'::jsonb)) <> 'array' then
    raise exception 'Invalid execution payload' using errcode = '22023';
  end if;

  select farm_id into v_farm_id
  from public.runs
  where id = p_run_id and user_id = v_user_id
  for update;

  if v_farm_id is null then
    raise exception 'Run not found' using errcode = '22023';
  end if;

  select email into v_email from public.profiles where id = v_user_id;

  for v_step in select value from jsonb_array_elements(coalesce(p_steps, '[]'::jsonb))
  loop
    insert into public.run_steps (
      id, run_id, agent, parent_step_id, input, output, evidence, status,
      latency_ms, estimated_cost, started_at, completed_at
    ) values (
      (v_step ->> 'id')::uuid,
      p_run_id,
      (v_step ->> 'agent')::public.agent_name,
      nullif(v_step ->> 'parentStepId', '')::uuid,
      coalesce(v_step -> 'input', '{}'::jsonb),
      coalesce(v_step -> 'output', '{}'::jsonb),
      coalesce(v_step -> 'evidence', '[]'::jsonb),
      (v_step ->> 'status')::public.step_status,
      (v_step ->> 'latencyMs')::integer,
      (v_step ->> 'estimatedCost')::numeric,
      (v_step ->> 'startedAt')::timestamptz,
      (v_step ->> 'completedAt')::timestamptz
    )
    on conflict (id) do update
      set output = excluded.output,
          evidence = excluded.evidence,
          status = excluded.status,
          latency_ms = excluded.latency_ms,
          estimated_cost = excluded.estimated_cost,
          completed_at = excluded.completed_at;
  end loop;

  for v_action in select value from jsonb_array_elements(coalesce(p_actions, '[]'::jsonb))
  loop
    v_parcel_id := (v_action ->> 'parcelId')::uuid;
    if not exists (
      select 1 from public.parcels where id = v_parcel_id and farm_id = v_farm_id
    ) then
      raise exception 'Action parcel not found' using errcode = '22023';
    end if;

    insert into public.actions (
      id, run_id, parcel_id, type, status, explanation, confidence,
      scheduled_for, notification_recipient, created_at
    ) values (
      (v_action ->> 'id')::uuid,
      p_run_id,
      v_parcel_id,
      (v_action ->> 'decision')::public.decision,
      (v_action ->> 'status')::public.action_status,
      v_action ->> 'explanation',
      (v_action ->> 'confidence')::numeric,
      (v_action ->> 'scheduledFor')::timestamptz,
      case when coalesce((v_action ->> 'notify')::boolean, false) then v_email else null end,
      coalesce((v_action ->> 'createdAt')::timestamptz, now())
    )
    on conflict (run_id, parcel_id) do update
      set type = excluded.type,
          status = excluded.status,
          explanation = excluded.explanation,
          confidence = excluded.confidence,
          scheduled_for = excluded.scheduled_for,
          notification_recipient = excluded.notification_recipient,
          updated_at = now();
  end loop;

  update public.runs
  set final_decision = p_final_decision,
      estimated_cost = p_estimated_cost
  where id = p_run_id and user_id = v_user_id;
end;
$$;

create function public.complete_agency_operations(
  p_run_id uuid,
  p_status public.run_status,
  p_operation_step jsonb,
  p_notification_results jsonb default '[]'::jsonb,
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
  v_result jsonb;
begin
  if v_user_id is null then
    raise exception 'Unauthorized' using errcode = '42501';
  end if;
  if p_status not in ('completed', 'failed') then
    raise exception 'Invalid final status' using errcode = '22023';
  end if;
  if jsonb_typeof(coalesce(p_operation_step, '{}'::jsonb)) <> 'object'
     or jsonb_typeof(coalesce(p_notification_results, '[]'::jsonb)) <> 'array' then
    raise exception 'Invalid operations payload' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.runs where id = p_run_id and user_id = v_user_id
  ) then
    raise exception 'Run not found' using errcode = '22023';
  end if;

  insert into public.run_steps (
    id, run_id, agent, parent_step_id, input, output, evidence, status,
    latency_ms, estimated_cost, started_at, completed_at
  ) values (
    (p_operation_step ->> 'id')::uuid,
    p_run_id,
    'operations_agent',
    nullif(p_operation_step ->> 'parentStepId', '')::uuid,
    coalesce(p_operation_step -> 'input', '{}'::jsonb),
    coalesce(p_operation_step -> 'output', '{}'::jsonb),
    coalesce(p_operation_step -> 'evidence', '[]'::jsonb),
    (p_operation_step ->> 'status')::public.step_status,
    (p_operation_step ->> 'latencyMs')::integer,
    (p_operation_step ->> 'estimatedCost')::numeric,
    (p_operation_step ->> 'startedAt')::timestamptz,
    coalesce((p_operation_step ->> 'completedAt')::timestamptz, now())
  )
  on conflict (id) do update
    set output = excluded.output,
        evidence = excluded.evidence,
        status = excluded.status,
        latency_ms = excluded.latency_ms,
        estimated_cost = excluded.estimated_cost,
        completed_at = excluded.completed_at;

  for v_result in select value from jsonb_array_elements(coalesce(p_notification_results, '[]'::jsonb))
  loop
    update public.actions
    set status = case
          when v_result ->> 'status' = 'sent' then 'completed'::public.action_status
          else 'failed'::public.action_status
        end,
        notified_at = case when v_result ->> 'status' = 'sent' then now() else null end,
        updated_at = now()
    where run_id = p_run_id
      and parcel_id = (v_result ->> 'parcelId')::uuid;
  end loop;

  update public.runs
  set status = p_status,
      completed_at = now(),
      latency_ms = p_latency_ms,
      estimated_cost = p_estimated_cost
  where id = p_run_id and user_id = v_user_id;
end;
$$;

revoke all on function public.commit_agency_execution(uuid, public.decision, jsonb, jsonb, numeric) from public, anon;
revoke all on function public.complete_agency_operations(uuid, public.run_status, jsonb, jsonb, integer, numeric) from public, anon;
grant execute on function public.commit_agency_execution(uuid, public.decision, jsonb, jsonb, numeric) to authenticated;
grant execute on function public.complete_agency_operations(uuid, public.run_status, jsonb, jsonb, integer, numeric) to authenticated;

update public.evaluations
set expected_decision = 'escalar'
where definition_key = 'summary_routing' and user_id is null;
