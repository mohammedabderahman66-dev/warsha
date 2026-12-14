begin;

revoke execute on function public.increment_project_metric(text, text)
  from public, anon, authenticated;
grant execute on function public.increment_project_metric(text, text)
  to service_role;

drop policy if exists project_stats_write_admin on public.project_stats;
create policy project_stats_insert_admin on public.project_stats
  for insert to authenticated
  with check ((select app_private.is_admin()));
create policy project_stats_update_admin on public.project_stats
  for update to authenticated
  using ((select app_private.is_admin()))
  with check ((select app_private.is_admin()));
create policy project_stats_delete_admin on public.project_stats
  for delete to authenticated
  using ((select app_private.is_admin()));

commit;
