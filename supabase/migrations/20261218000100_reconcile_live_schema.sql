-- يوثّق ما هو موجود في القاعدة الحية ولم يكن في المستودع: profiles و ratings و comments
-- و view اسمه project_rating ودوالها وسياساتها وصلاحيات الأعمدة.
-- الملف idempotent: تشغيله على القاعدة الحية لا يغيّر شيئًا، وتشغيله على قاعدة جديدة يبني نفس البنية.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.ratings (
  project_id text not null references public.projects(id) on update cascade on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  stars smallint not null check (stars >= 1 and stars <= 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  project_id text not null references public.projects(id) on update cascade on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) >= 2 and char_length(btrim(body)) <= 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  created_at timestamptz not null default now()
);

create index if not exists comments_project_idx on public.comments (project_id, status, created_at desc);
create index if not exists comments_user_idx on public.comments (user_id);

alter table public.profiles enable row level security;
alter table public.ratings enable row level security;
alter table public.comments enable row level security;

create or replace view public.project_rating with (security_invoker = true) as
  select project_id, round(avg(stars), 1) as average, count(*)::integer as total
  from public.ratings
  group by project_id;

create or replace function app_private.limit_comment_rate()
returns trigger language plpgsql set search_path = '' as $$
begin
  if exists (
    select 1 from public.comments c
    where c.user_id = new.user_id and c.project_id = new.project_id
      and c.created_at > now() - interval '1 minute'
  ) then
    raise exception 'comment_rate_limited' using errcode = 'P0001';
  end if;
  if (
    select count(*) from public.comments c
    where c.user_id = new.user_id and c.created_at > now() - interval '1 day'
  ) >= 20 then
    raise exception 'comment_daily_limit' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create or replace function app_private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  begin
    insert into public.profiles (id, display_name, avatar_url)
    values (
      new.id,
      left(coalesce(
        nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
        nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
        nullif(btrim(new.raw_user_meta_data ->> 'user_name'), ''),
        'مستخدم ورشة'
      ), 60),
      coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
    )
    on conflict (id) do nothing;
  exception when others then
    raise warning 'profile creation failed for %: %', new.id, sqlerrm;
  end;
  return new;
end;
$$;

drop trigger if exists ratings_touch_updated_at on public.ratings;
create trigger ratings_touch_updated_at before update on public.ratings
  for each row execute function app_private.touch_updated_at();

drop trigger if exists comments_rate_limit on public.comments;
create trigger comments_rate_limit before insert on public.comments
  for each row execute function app_private.limit_comment_rate();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function app_private.handle_new_user();

-- السياسات
drop policy if exists profiles_read_all on public.profiles;
create policy profiles_read_all on public.profiles for select to anon, authenticated using (true);
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists ratings_read_all on public.ratings;
create policy ratings_read_all on public.ratings for select to anon, authenticated using (true);
drop policy if exists ratings_insert_own on public.ratings;
create policy ratings_insert_own on public.ratings for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.projects p where p.id = ratings.project_id and p.is_published));
drop policy if exists ratings_update_own on public.ratings;
create policy ratings_update_own on public.ratings for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists ratings_delete_own on public.ratings;
create policy ratings_delete_own on public.ratings for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists comments_read_approved_or_own on public.comments;
create policy comments_read_approved_or_own on public.comments for select to anon, authenticated
  using (status = 'approved' or user_id = (select auth.uid()));
drop policy if exists comments_insert_own_pending on public.comments;
create policy comments_insert_own_pending on public.comments for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending'
    and exists (select 1 from public.projects p where p.id = comments.project_id and p.is_published));
drop policy if exists comments_delete_own on public.comments;
create policy comments_delete_own on public.comments for delete to authenticated using (user_id = (select auth.uid()));

-- صلاحيات الجداول والأعمدة (المستخدم يكتب أعمدة محددة فقط)
grant select on public.profiles, public.ratings, public.comments, public.project_rating to anon, authenticated;
grant delete on public.comments, public.ratings to authenticated;
grant insert (project_id, body) on public.comments to authenticated;
grant insert (project_id, stars), update (stars) on public.ratings to authenticated;
grant insert (id, display_name, avatar_url), update (display_name, avatar_url) on public.profiles to authenticated;
