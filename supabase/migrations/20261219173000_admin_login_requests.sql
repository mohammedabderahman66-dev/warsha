create table if not exists public.admin_requests (
  id uuid primary key default gen_random_uuid(),
  poll_hash text not null,
  ua text,
  ip text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'denied', 'used')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '10 minutes'
);
alter table public.admin_requests enable row level security;
revoke all on public.admin_requests from anon, authenticated;

create or replace function public.admin_request_info(p_id uuid)
returns table (ua text, ip text, created_at timestamptz, status text, expired boolean)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not app_private.is_admin() then
    return;
  end if;
  return query
    select r.ua, r.ip, r.created_at, r.status, r.expires_at <= now()
    from public.admin_requests r where r.id = p_id;
end;
$$;

create or replace function public.admin_decide(p_id uuid, p_ok boolean)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare n int;
begin
  if not app_private.is_admin() then
    return false;
  end if;
  update public.admin_requests
     set status = case when p_ok then 'approved' else 'denied' end
   where id = p_id and status = 'pending' and expires_at > now();
  get diagnostics n = row_count;
  return n = 1;
end;
$$;

revoke all on function public.admin_request_info(uuid) from public, anon;
revoke all on function public.admin_decide(uuid, boolean) from public, anon;
grant execute on function public.admin_request_info(uuid) to authenticated;
grant execute on function public.admin_decide(uuid, boolean) to authenticated;
