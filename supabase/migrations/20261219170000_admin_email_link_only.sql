create or replace function app_private.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()))
    and exists (
      select 1
      from jsonb_array_elements(coalesce((select auth.jwt()) -> 'amr', '[]'::jsonb)) a
      where a ->> 'method' in ('otp', 'magiclink')
        and to_timestamp((a ->> 'timestamp')::bigint) > now() - interval '12 hours'
    );
$$;
