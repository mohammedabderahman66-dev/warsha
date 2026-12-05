begin;

create schema if not exists app_private;
revoke all on schema app_private from public, anon, authenticated;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create unique index if not exists admin_users_single_admin on public.admin_users ((true));

create table if not exists public.projects (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(trim(name)) between 1 and 160),
  package_name text not null default '',
  version text not null default '',
  version_code bigint not null default 0 check (version_code >= 0),
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  apk_url text not null default '',
  accent text not null default '#f2b01e' check (accent ~ '^#[0-9A-Fa-f]{6}$'),
  icon_url text not null default '',
  page_url text not null default '',
  description text not null default '',
  changelog text not null default '',
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_stats (
  project_id text primary key references public.projects(id) on delete cascade,
  views bigint not null default 0 check (views >= 0),
  downloads bigint not null default 0 check (downloads >= 0),
  updated_at timestamptz not null default now()
);

create or replace function app_private.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()));
$$;
revoke all on function app_private.is_admin() from public, anon, authenticated;
grant usage on schema app_private to anon, authenticated;
grant execute on function app_private.is_admin() to anon, authenticated;

create or replace function app_private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists projects_touch_updated_at on public.projects;
create trigger projects_touch_updated_at before update on public.projects
for each row execute function app_private.touch_updated_at();

create or replace function app_private.ensure_project_stats()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.project_stats(project_id) values (new.id) on conflict (project_id) do nothing;
  return new;
end;
$$;

drop trigger if exists projects_create_stats on public.projects;
create trigger projects_create_stats after insert on public.projects
for each row execute function app_private.ensure_project_stats();

create or replace function public.increment_project_metric(p_project_id text, p_metric text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  result public.project_stats;
begin
  if p_metric not in ('view', 'download') then
    raise exception 'invalid metric' using errcode = '22023';
  end if;
  if not exists (select 1 from public.projects where id = p_project_id and is_published) then
    raise exception 'project not found' using errcode = 'P0002';
  end if;
  insert into public.project_stats(project_id) values (p_project_id) on conflict (project_id) do nothing;
  if p_metric = 'view' then
    update public.project_stats set views = views + 1, updated_at = now()
      where project_id = p_project_id returning * into result;
  else
    update public.project_stats set downloads = downloads + 1, updated_at = now()
      where project_id = p_project_id returning * into result;
  end if;
  return jsonb_build_object('project_id', result.project_id, 'views', result.views, 'downloads', result.downloads);
end;
$$;
revoke all on function public.increment_project_metric(text, text) from public;
grant execute on function public.increment_project_metric(text, text) to anon, authenticated;
grant execute on function public.increment_project_metric(text, text) to service_role;

alter table public.admin_users enable row level security;
alter table public.projects enable row level security;
alter table public.project_stats enable row level security;

drop policy if exists projects_read_published_or_admin on public.projects;
create policy projects_read_published_or_admin on public.projects
  for select to anon, authenticated using (is_published or (select app_private.is_admin()));
drop policy if exists projects_insert_admin on public.projects;
create policy projects_insert_admin on public.projects
  for insert to authenticated with check ((select app_private.is_admin()));
drop policy if exists projects_update_admin on public.projects;
create policy projects_update_admin on public.projects
  for update to authenticated using ((select app_private.is_admin()))
  with check ((select app_private.is_admin()));
drop policy if exists projects_delete_admin on public.projects;
create policy projects_delete_admin on public.projects
  for delete to authenticated using ((select app_private.is_admin()));

drop policy if exists project_stats_read_published on public.project_stats;
create policy project_stats_read_published on public.project_stats
  for select to anon, authenticated using (
    exists (select 1 from public.projects p where p.id = project_id and p.is_published)
    or (select app_private.is_admin())
  );
drop policy if exists project_stats_write_admin on public.project_stats;
create policy project_stats_write_admin on public.project_stats
  for all to authenticated using ((select app_private.is_admin()))
  with check ((select app_private.is_admin()));

revoke all on public.projects, public.project_stats from anon, authenticated;
grant select on public.projects, public.project_stats to anon, authenticated;
grant insert, update, delete on public.projects, public.project_stats to authenticated;
revoke all on public.admin_users from anon, authenticated;

insert into public.projects
  (id,name,package_name,version,version_code,size_bytes,apk_url,accent,icon_url,page_url,description,changelog,is_published,updated_at)
values
  ('bani-apk','باني APK','dev.apkbuilder','2.1',3,1103622,
   'https://github.com/mohammedabderahman66-dev/warsha/releases/download/bani-apk-v2.1/bani-apk.apk',
   '#1f6feb','https://mohammedabderahman66-dev.github.io/warsha/icons/bani-apk.png',
   'https://mohammedabderahman66-dev.github.io/warsha/apps/bani-apk/',
   'باني APK أداة لبناء تطبيقات أندرويد عبر GitHub Actions. يتطلب اتصالًا بالإنترنت لتنفيذ سير العمل.','',true,'2026-12-02'),
  ('codex-hub','Codex Hub','com.codexhub.app','1.0.0',1,13130521,
   'https://github.com/mohammedabderahman66-dev/warsha/releases/download/codex-hub-v1.0.0/codex-hub.apk',
   '#2A4B9B','https://mohammedabderahman66-dev.github.io/warsha/icons/codex-hub.png',
   'https://mohammedabderahman66-dev.github.io/warsha/apps/codex-hub/',
   'يجمع Codex Hub وكلاء كودكس على هاتفك في مركز واحد. يتطلب اتصالًا بالإنترنت.','',true,'2026-12-05')
on conflict (id) do nothing;

insert into public.project_stats(project_id)
select id from public.projects on conflict (project_id) do nothing;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('warsha-assets','warsha-assets',true,104857600,
  array['application/vnd.android.package-archive','image/png','image/jpeg','image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists warsha_assets_public_read on storage.objects;
create policy warsha_assets_public_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'warsha-assets');
drop policy if exists warsha_assets_admin_insert on storage.objects;
create policy warsha_assets_admin_insert on storage.objects
  for insert to authenticated with check (bucket_id = 'warsha-assets' and (select app_private.is_admin()));
drop policy if exists warsha_assets_admin_update on storage.objects;
create policy warsha_assets_admin_update on storage.objects
  for update to authenticated using (bucket_id = 'warsha-assets' and (select app_private.is_admin()))
  with check (bucket_id = 'warsha-assets' and (select app_private.is_admin()));
drop policy if exists warsha_assets_admin_delete on storage.objects;
create policy warsha_assets_admin_delete on storage.objects
  for delete to authenticated using (bucket_id = 'warsha-assets' and (select app_private.is_admin()));

commit;
