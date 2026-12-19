-- تعليقات وتقييمات بلا حساب. الكتابة عبر دالتين فقط (لا إدخال مباشر من الزوار)،
-- والمراجعة والحذف للأدمن كما هما. المعرّف device_id رقم عشوائي يحفظه المتصفح لتحديد الحدود اليومية.

alter table public.comments alter column user_id drop not null;
alter table public.comments add column if not exists author_name text;
alter table public.comments add column if not exists device_id uuid;
create index if not exists comments_device_idx on public.comments (device_id, created_at desc);

create table if not exists public.anon_ratings (
  project_id text not null references public.projects(id) on update cascade on delete cascade,
  device_id uuid not null,
  stars smallint not null check (stars between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (project_id, device_id)
);
alter table public.anon_ratings enable row level security;
drop policy if exists anon_ratings_read on public.anon_ratings;
create policy anon_ratings_read on public.anon_ratings for select to anon, authenticated using (true);
revoke all on public.anon_ratings from anon, authenticated;
grant select (project_id, stars) on public.anon_ratings to anon, authenticated;

create or replace view public.project_rating with (security_invoker = true) as
  select project_id, round(avg(stars), 1) as average, count(*)::integer as total
  from (select project_id, stars from public.ratings union all select project_id, stars from public.anon_ratings) r
  group by project_id;

-- device_id لا يُقرأ علنًا
revoke select on public.comments from anon, authenticated;
grant select (id, project_id, user_id, body, status, created_at, author_name) on public.comments to anon, authenticated;

create or replace function public.submit_comment(p_project text, p_name text, p_body text, p_device uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_name text := left(btrim(coalesce(p_name, '')), 40);
  v_body text := btrim(coalesce(p_body, ''));
begin
  if p_device is null or char_length(v_body) < 2 or char_length(v_body) > 500 then
    raise exception 'invalid_comment';
  end if;
  if v_name = '' then v_name := 'زائر'; end if;
  if not exists (select 1 from public.projects where id = p_project and is_published) then
    raise exception 'project_not_found';
  end if;
  if exists (select 1 from public.comments where device_id = p_device and project_id = p_project and created_at > now() - interval '1 minute') then
    raise exception 'comment_rate_limited';
  end if;
  if (select count(*) from public.comments where device_id = p_device and created_at > now() - interval '1 day') >= 10 then
    raise exception 'comment_daily_limit';
  end if;
  if (select count(*) from public.comments where status = 'pending') >= 500 then
    raise exception 'comment_rate_limited';
  end if;
  insert into public.comments (project_id, user_id, author_name, body, device_id, status)
  values (p_project, null, v_name, v_body, p_device, 'pending');
end;
$$;

create or replace function public.submit_rating(p_project text, p_stars integer, p_device uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_device is null or p_stars is null or p_stars < 1 or p_stars > 5 then
    raise exception 'invalid_rating';
  end if;
  if not exists (select 1 from public.projects where id = p_project and is_published) then
    raise exception 'project_not_found';
  end if;
  if (select count(*) from public.anon_ratings where device_id = p_device and updated_at > now() - interval '1 day') >= 40 then
    raise exception 'rating_limit';
  end if;
  insert into public.anon_ratings (project_id, device_id, stars) values (p_project, p_device, p_stars)
  on conflict (project_id, device_id) do update set stars = excluded.stars, updated_at = now();
end;
$$;

revoke all on function public.submit_comment(text, text, text, uuid) from public;
revoke all on function public.submit_rating(text, integer, uuid) from public;
grant execute on function public.submit_comment(text, text, text, uuid) to anon, authenticated;
grant execute on function public.submit_rating(text, integer, uuid) to anon, authenticated;
