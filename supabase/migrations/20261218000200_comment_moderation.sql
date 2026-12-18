-- إصلاح مراجعة التعليقات في لوحة الإدارة.
-- قبل هذا الملف: الأدمن لا يستطيع قراءة التعليقات المعلّقة (السياسة تعرض المعتمد وتعليقات صاحبها فقط)،
-- ولا يستطيع تغيير status (لا سياسة UPDATE ولا صلاحية عمود). لوحة admin.js تعتمد على الاثنين.
-- كل السياسات هنا للأدمن فقط (app_private.is_admin)، فلا تأثير على الزوار.

drop policy if exists comments_read_admin on public.comments;
create policy comments_read_admin on public.comments for select to authenticated
  using ((select app_private.is_admin()));

drop policy if exists comments_update_admin on public.comments;
create policy comments_update_admin on public.comments for update to authenticated
  using ((select app_private.is_admin()))
  with check ((select app_private.is_admin()));

drop policy if exists comments_delete_admin on public.comments;
create policy comments_delete_admin on public.comments for delete to authenticated
  using ((select app_private.is_admin()));

-- الأدمن يغيّر status فقط. صلاحية العمود وحدها لا تكفي لغير الأدمن لأن السياسة تمنعهم.
grant update (status) on public.comments to authenticated;
