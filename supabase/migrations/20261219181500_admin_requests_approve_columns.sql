alter table public.admin_requests add column if not exists approve_hash text;
alter table public.admin_requests add column if not exists location text;
