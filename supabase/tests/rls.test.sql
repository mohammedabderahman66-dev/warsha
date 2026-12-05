begin;
select plan(4);

set local role anon;
select throws_ok(
  $$insert into public.projects(id,name) values ('non-admin-anon','غير مصرح')$$,
  '42501', null, 'anonymous users cannot insert projects'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
select throws_ok(
  $$insert into public.projects(id,name) values ('non-admin-user','غير مصرح')$$,
  '42501', null, 'authenticated non-admin users cannot insert projects'
);
select is((with changed as (
  update public.projects set name = 'غير مصرح' where id = 'bani-apk' returning 1
) select count(*)::integer from changed), 0, 'authenticated non-admin users cannot update projects');
select is((with changed as (
  delete from public.projects where id = 'bani-apk' returning 1
) select count(*)::integer from changed), 0, 'authenticated non-admin users cannot delete projects');
reset role;

select finish();
rollback;
