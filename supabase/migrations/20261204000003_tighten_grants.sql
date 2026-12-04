-- SPACE++ — تضييق الصلاحيات بعد المرحلة الثانية.
-- Supabase يمنح الزائر (anon) والمستخدم (authenticated) كل الصلاحيات على أي جدول جديد تلقائيًا.
-- RLS كان يمنع الصفوف، لكن نزيل كل ما لا نحتاجه صراحةً، ومنه TRUNCATE وتعديل نص الملاحظة.
-- هذا الملف يزيل صلاحيات فقط، ولا يضيف شيئًا ولا يمس البيانات.

revoke all on public.sessions, public.session_items, public.drill_feedback from anon, authenticated;

grant select, insert, update, delete on public.sessions, public.session_items to authenticated;
grant select, insert on public.drill_feedback to authenticated;
grant update (status) on public.drill_feedback to authenticated;

-- دوال المشغّلات لا تُستدعى مباشرة.
revoke all on function public.feedback_rate_limit() from public, anon, authenticated;
revoke all on function public.touch_updated_at() from public, anon, authenticated;
