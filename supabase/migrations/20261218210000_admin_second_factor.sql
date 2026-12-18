create table if not exists app_private.admin_challenges (
  user_id uuid primary key references auth.users(id) on delete cascade,
  expires_at timestamptz not null
);

create table if not exists app_private.admin_sessions (
  session_id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  device text not null,
  day date not null default current_date,
  expires_at timestamptz not null
);
create index if not exists admin_sessions_user_day on app_private.admin_sessions (user_id, day);

create or replace function app_private.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()))
    and exists (
      select 1 from app_private.admin_sessions s
      where s.user_id = (select auth.uid())
        and s.session_id = nullif((select auth.jwt()) ->> 'session_id', '')::uuid
        and s.expires_at > now()
    );
$$;

create or replace function public.admin_status()
returns text
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (select 1 from public.admin_users where user_id = auth.uid()) then
    return 'none';
  end if;
  return case when app_private.is_admin() then 'ok' else 'pending' end;
end;
$$;

create or replace function public.admin_begin()
returns boolean
language plpgsql security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (select 1 from public.admin_users where user_id = auth.uid()) then
    return false;
  end if;
  insert into app_private.admin_challenges (user_id, expires_at)
  values (auth.uid(), now() + interval '10 minutes')
  on conflict (user_id) do update set expires_at = excluded.expires_at;
  return true;
end;
$$;

create or replace function public.admin_confirm(p_device text)
returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  sid uuid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  otp_at bigint;
begin
  if uid is null or sid is null or coalesce(length(p_device), 0) < 8
     or not exists (select 1 from public.admin_users where user_id = uid) then
    return 'denied';
  end if;
  if not exists (select 1 from app_private.admin_challenges where user_id = uid and expires_at > now()) then
    return 'no_challenge';
  end if;
  select max((a ->> 'timestamp')::bigint) into otp_at
  from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) a
  where a ->> 'method' in ('otp', 'magiclink');
  if otp_at is null or to_timestamp(otp_at) < now() - interval '5 minutes' then
    return 'no_otp';
  end if;
  if not exists (select 1 from app_private.admin_sessions where user_id = uid and day = current_date and device = p_device)
     and (select count(distinct device) from app_private.admin_sessions where user_id = uid and day = current_date) >= 2 then
    return 'limit';
  end if;
  insert into app_private.admin_sessions (session_id, user_id, device, expires_at)
  values (sid, uid, p_device, now() + interval '12 hours')
  on conflict (session_id) do nothing;
  delete from app_private.admin_challenges where user_id = uid;
  return 'ok';
end;
$$;

revoke all on function public.admin_status() from public, anon;
revoke all on function public.admin_begin() from public, anon;
revoke all on function public.admin_confirm(text) from public, anon;
grant execute on function public.admin_status() to authenticated;
grant execute on function public.admin_begin() to authenticated;
grant execute on function public.admin_confirm(text) to authenticated;
