-- اختبارات المرحلة الثانية: الوحدات التدريبية والملاحظات. تُشغَّل بعد rls_test.sql.
\set ON_ERROR_STOP on
\o /dev/null
-- عضو ثانٍ (مدرب آخر) وغير عضو.
insert into public.members (user_id, role) values ('00000000-0000-0000-0000-00000000000d', 'coach');

create or replace function pg_temp.as_user(uid text, email text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', uid, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'email', email)::text, true);
end $$;
create or replace function pg_temp.ok(cond boolean, msg text) returns void language plpgsql as $$
begin if not coalesce(cond, false) then raise exception 'FAIL: %', msg; end if; raise notice 'PASS: %', msg; end $$;
create or replace function pg_temp.raises(sql text, msg text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then raise notice 'PASS: % (%)', msg, sqlerrm; return; end;
  raise exception 'FAIL: % (no error)', msg;
end $$;

-- ١. المدرب ينشئ وحدة بعناصر من المكتبة وعنصر حر.
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c', 'coach@test.local');
set local role authenticated;
select public.save_session(null, 'وحدة اختبار', 12, 14, current_date, 'ملاحظة عامة', null,
  jsonb_build_array(
    jsonb_build_object('phase','warmup','drill_id',(select id from public.drills where number=11),'minutes',12),
    jsonb_build_object('phase','main','drill_id',(select id from public.drills where number=7),'minutes',15),
    jsonb_build_object('phase','closing','custom_title','مباراة حرة','minutes',20)
  )) as sid \gset
select pg_temp.ok((select count(*) from public.session_items where session_id = :'sid') = 3, 'المدرب يحفظ وحدة بثلاثة عناصر');
select pg_temp.ok((select sum(minutes) from public.session_items where session_id = :'sid') = 47, 'مجموع المدد محفوظ');
-- إعادة ترتيب وتعديل مدة
select public.save_session(:'sid', 'وحدة اختبار معدلة', 12, 14, current_date, null, null,
  jsonb_build_array(
    jsonb_build_object('phase','main','drill_id',(select id from public.drills where number=7),'minutes',18),
    jsonb_build_object('phase','warmup','drill_id',(select id from public.drills where number=11),'minutes',10)
  ));
select pg_temp.ok((select string_agg(phase || ':' || minutes, ',' order by position) from public.session_items where session_id = :'sid') = 'main:18,warmup:10', 'التعديل والترتيب محفوظان');
select public.duplicate_session(:'sid') as dup \gset
select pg_temp.ok((select count(*) from public.sessions) = 2, 'نسخ الوحدة');
select pg_temp.ok((select count(*) from public.session_items where session_id = :'dup') = 2, 'النسخة تحمل العناصر');
delete from public.sessions where id = :'dup';
select pg_temp.ok((select count(*) from public.session_items where session_id = :'dup') = 0, 'حذف الوحدة يحذف عناصرها');
commit;

-- ٢. حدود الإدخال.
do $$ begin
  perform pg_temp.as_user('00000000-0000-0000-0000-00000000000c', 'coach@test.local');
  set local role authenticated;
  perform pg_temp.raises($q$select public.save_session(null,'x',null,null,null,null,null,
    (select jsonb_agg(jsonb_build_object('phase','main','custom_title','t','minutes',5)) from generate_series(1,31)))$q$, 'أكثر من ٣٠ عنصرًا مرفوض');
  perform pg_temp.raises($q$select public.save_session(null,'x',null,null,null,null,null,
    jsonb_build_array(jsonb_build_object('phase','main','drill_id',(select id from public.drills where number=999),'minutes',5)))$q$, 'المدرب لا يضيف تمرينًا مسودة');
  perform pg_temp.raises($q$select public.save_session(null,'   ',null,null,null,null,null,'[]')$q$, 'العنوان الفارغ مرفوض');
  perform pg_temp.raises($q$select public.save_session(null,'x',null,null,null,null,null,
    jsonb_build_array(jsonb_build_object('phase','main','custom_title','t','minutes',500)))$q$, 'المدة غير المنطقية مرفوضة');
end $$;

-- ٣. مدرب آخر لا يصل إلى وحدة غيره.
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d', 'other@test.local');
set local role authenticated;
select pg_temp.ok((select count(*) from public.sessions) = 0, 'مدرب آخر لا يرى الوحدة');
select pg_temp.ok((select count(*) from public.session_items) = 0, 'مدرب آخر لا يرى العناصر');
with u as (update public.sessions set title = 'اختراق' where id = :'sid' returning 1)
select pg_temp.ok((select count(*) from u) = 0, 'مدرب آخر لا يعدّل الوحدة');
with d as (delete from public.sessions where id = :'sid' returning 1)
select pg_temp.ok((select count(*) from d) = 0, 'مدرب آخر لا يحذف الوحدة');
commit;
select set_config('my.sid', :'sid', false);
do $$ begin
  perform pg_temp.as_user('00000000-0000-0000-0000-00000000000d', 'other@test.local');
  set local role authenticated;
  perform pg_temp.raises(format('select public.duplicate_session(%L)', current_setting('my.sid')), 'مدرب آخر لا ينسخ الوحدة');
  perform pg_temp.raises(format('select public.save_session(%L,''x'',null,null,null,null,null,''[]'')', current_setting('my.sid')), 'مدرب آخر لا يحفظ فوق الوحدة');
  perform pg_temp.raises(format($q$insert into public.session_items (session_id, phase, position, custom_title, minutes) values (%L,'main',9,'دخيل',5)$q$, current_setting('my.sid')), 'مدرب آخر لا يضيف عناصر');
end $$;

-- ٤. غير العضو لا ينشئ وحدات.
do $$ begin
  perform pg_temp.as_user('00000000-0000-0000-0000-00000000000e', 'brute@test.local');
  set local role authenticated;
  perform pg_temp.raises($q$select public.save_session(null,'x',null,null,null,null,null,'[]')$q$, 'غير العضو لا ينشئ وحدة');
  perform pg_temp.raises($q$insert into public.sessions (title) values ('x')$q$, 'غير العضو لا يُدخل وحدة مباشرة');
end $$;

-- ٥. الملاحظات.
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c', 'coach@test.local');
set local role authenticated;
insert into public.drill_feedback (drill_id, kind, message) values ((select id from public.drills where number=7), 'suggestion', 'المسافة أكبر من اللازم لفئة U12');
select pg_temp.ok((select count(*) from public.drill_feedback) = 1, 'المدرب يرسل ملاحظة ويراها');
commit;
do $$ begin
  perform pg_temp.as_user('00000000-0000-0000-0000-00000000000c', 'coach@test.local');
  set local role authenticated;
  perform pg_temp.raises($q$insert into public.drill_feedback (drill_id, kind, message) values ((select id from public.drills where number=7), 'error', 'ab')$q$, 'الملاحظة القصيرة مرفوضة');
  perform pg_temp.raises($q$insert into public.drill_feedback (drill_id, kind, message, user_id) values ((select id from public.drills where number=7), 'error', 'باسم غيري', '00000000-0000-0000-0000-00000000000d')$q$, 'لا يرسل ملاحظة باسم غيره');
end $$;
do $$ declare n int; begin
  perform pg_temp.as_user('00000000-0000-0000-0000-00000000000c', 'coach@test.local');
  set local role authenticated;
  update public.drill_feedback set status = 'read';
  get diagnostics n = row_count;
  perform pg_temp.ok(n = 0, 'المدرب لا يغيّر حالة الملاحظة');
end $$;
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d', 'other@test.local');
set local role authenticated;
select pg_temp.ok((select count(*) from public.drill_feedback) = 0, 'مدرب آخر لا يقرأ ملاحظات غيره');
commit;
do $$ begin
  perform pg_temp.as_user('00000000-0000-0000-0000-00000000000e', 'brute@test.local');
  set local role authenticated;
  perform pg_temp.raises($q$insert into public.drill_feedback (drill_id, kind, message) values ((select id from public.drills where number=7), 'other', 'غير عضو')$q$, 'غير العضو لا يرسل ملاحظات');
end $$;
do $$ declare i int; begin
  perform pg_temp.as_user('00000000-0000-0000-0000-00000000000d', 'other@test.local');
  set local role authenticated;
  for i in 1..20 loop insert into public.drill_feedback (drill_id, kind, message) values ((select id from public.drills where number=5), 'other', 'ملاحظة رقم ' || i); end loop;
  perform pg_temp.raises($q$insert into public.drill_feedback (drill_id, kind, message) values ((select id from public.drills where number=5), 'other', 'الحادية والعشرون')$q$, 'الحد اليومي للملاحظات يعمل');
end $$;
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a', 'admin@test.local');
set local role authenticated;
select pg_temp.ok((select count(*) from public.drill_feedback) = 21, 'المدير يقرأ كل الملاحظات');
with u as (update public.drill_feedback set status = 'read' returning 1)
select pg_temp.ok((select count(*) from u) = 21, 'المدير يغيّر حالة الملاحظات');
select pg_temp.ok((select count(*) from public.sessions) = 0, 'المدير لا يرى وحدات المدربين');
rollback;
do $$ begin
  perform pg_temp.as_user('00000000-0000-0000-0000-00000000000a', 'admin@test.local');
  set local role authenticated;
  perform pg_temp.raises($q$update public.drill_feedback set message = 'تعديل النص'$q$, 'لا أحد يعدّل نص الملاحظة');
  perform pg_temp.raises('truncate public.sessions', 'لا أحد يفرغ جدول الوحدات');
end $$;

-- ٦. الزائر لا يستدعي دوال العضوية، والتمارين باقية بانتظار المراجعة.
do $$ begin
  set local role anon;
  perform pg_temp.raises('select public.is_member()', 'الزائر لا يستدعي is_member');
  perform pg_temp.raises('select 1 from public.sessions', 'الزائر لا يقرأ الوحدات');
  perform pg_temp.raises('select 1 from public.drill_feedback', 'الزائر لا يقرأ الملاحظات');
  perform pg_temp.raises($q$insert into public.drill_feedback (drill_id, kind, message) values ((select id from public.drills limit 1), 'other', 'زائر')$q$, 'الزائر لا يضيف ملاحظة');
  perform pg_temp.raises('truncate public.drill_feedback', 'الزائر لا يفرغ جدول الملاحظات');
end $$;
select pg_temp.ok((select count(*) from public.drills where number < 999 and status <> 'pending_review') = 0, 'كل التمارين ما زالت بانتظار المراجعة');
\o
select 'PHASE 2 TESTS PASSED' as result;
