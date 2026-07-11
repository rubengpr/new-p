-- Run after migrations. Every query is read-only and safe for CI or the SQL editor.

select table_name, pg_class.relrowsecurity as row_security
from information_schema.tables
join pg_class on pg_class.relname = information_schema.tables.table_name
join pg_namespace on pg_namespace.oid = pg_class.relnamespace
  and pg_namespace.nspname = information_schema.tables.table_schema
where table_schema = 'public'
  and table_name in (
    'profiles', 'farms', 'farm_members', 'parcels',
    'runs', 'run_steps', 'actions', 'evaluations'
  )
order by table_name;

select tablename, policyname, roles, cmd
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

select grantee, table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and grantee in ('anon', 'authenticated', 'service_role')
order by grantee, table_name, privilege_type;

select routine_name, security_type
from information_schema.routines
where routine_schema = 'public'
  and routine_name in (
    'ensure_shared_farm_membership',
    'create_run',
    'add_run_step',
    'complete_run_step',
    'complete_run',
    'record_evaluation'
  )
order by routine_name;

select id, slug, name, location
from public.farms
where id = '00000000-0000-4000-8000-000000000001';

select
  name,
  crop,
  moisture,
  previous_moisture,
  minimum_moisture,
  maximum_moisture,
  forecast_rain_mm,
  extract(epoch from (updated_at - previous_reading_at)) / 60 as reading_gap_minutes
from public.parcels
where farm_id = '00000000-0000-4000-8000-000000000001'
order by name;

select definition_key, expected_decision, version
from public.evaluations
where farm_id = '00000000-0000-4000-8000-000000000001'
  and user_id is null
order by definition_key;

select
  count(*) filter (where name = 'Parcela Norte' and moisture < minimum_moisture and forecast_rain_mm = 0) = 1
    as clear_deficit_is_seeded,
  count(*) filter (where name = 'Parcela Sur' and moisture < minimum_moisture and forecast_rain_mm = 12) = 1
    as rain_delay_is_seeded,
  count(*) filter (where name = 'Parcela Este' and moisture between minimum_moisture and maximum_moisture) = 1
    as healthy_parcel_is_seeded,
  count(*) filter (
    where name = 'Parcela Oeste'
      and abs(moisture - previous_moisture) > 20
      and updated_at - previous_reading_at < interval '1 hour'
  ) = 1 as sensor_anomaly_is_seeded
from public.parcels;
