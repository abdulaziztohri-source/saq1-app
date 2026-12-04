-- اختبارات الصلاحيات. كل فشل يرفع استثناء ويوقف التشغيل.
\set ON_ERROR_STOP on
\o /dev/null
insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test.local'),
  ('00000000-0000-0000-0000-00000000000c', 'coach@test.local'),
  ('00000000-0000-0000-0000-00000000000d', 'other@test.local'),
  ('00000000-0000-0000-0000-00000000000e', 'brute@test.local');
insert into public.members (user_id, role) values ('00000000-0000-0000-0000-00000000000a', 'admin');
insert into public.drills (number,title,age_min,age_max,players_min,players_max,players_text,area,duration_min,duration_text,intensity,status)
  values (999,'مسودة اختبار',10,12,2,4,'٢–٤','مربع',10,'١٠ د','منخفضة','draft');

create or replace function pg_temp.as_user(uid text, email text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', uid, true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'email', email)::text, true);
end $$;
create or replace function pg_temp.ok(cond boolean, msg text) returns void language plpgsql as $$
begin if not coalesce(cond, false) then raise exception 'FAIL: %', msg; end if; raise notice 'PASS: %', msg; end $$;

-- ١. المدير ينشئ دعوة مقيدة ببريد المدرب.
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a', 'admin@test.local');
set local role authenticated;
select public.create_invite('coach@test.local', 1, 30, 'اختبار') as code \gset
select pg_temp.ok(:'code' ~ '^SPACE-[A-Z2-9]{8}$', 'رمز الدعوة بالصيغة الصحيحة');
commit;
select pg_temp.ok((select count(*) from public.invites where code_hash = :'code') = 0, 'الرمز لا يُخزَّن نصًا');

-- ٢. زائر غير مسجل: يطلب دعوة فقط، ولا يرى شيئًا.
begin;
set local role anon;
insert into public.invite_requests (email, name) values ('new@test.local', 'مدرب');
commit;
do $$ begin
  set local role anon;
  begin
    perform 1 from public.drills;
    raise exception 'FAIL: anon read drills';
  exception when insufficient_privilege then raise notice 'PASS: الزائر لا يرى التمارين';
  end;
end $$;
do $$ begin
  set local role anon;
  begin
    perform public.redeem_invite('X');
    raise exception 'FAIL: anon redeem allowed';
  exception when insufficient_privilege then raise notice 'PASS: الزائر لا يستطيع استخدام الدعوة';
  end;
end $$;
do $$ begin
  set local role anon;
  begin
    perform 1 from public.invite_requests;
    raise exception 'FAIL: anon read requests';
  exception when insufficient_privilege then raise notice 'PASS: الزائر لا يقرأ طلبات الدعوة';
  end;
end $$;

-- ٣. مستخدم مسجل بلا دعوة: طلب الدعوة لا يمنحه دخولًا.
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c', 'coach@test.local');
set local role authenticated;
insert into public.invite_requests (email) values ('coach@test.local');
select pg_temp.ok(not public.is_member(), 'طلب الدعوة لا يمنح عضوية');
select pg_temp.ok((select count(*) from public.drills) = 0, 'غير العضو لا يرى التمارين');
select pg_temp.ok((select count(*) from public.templates) = 0, 'غير العضو لا يرى القوالب');
commit;

-- ٤. رمز صحيح لكن لبريد آخر: مرفوض.
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d', 'other@test.local');
set local role authenticated;
select pg_temp.ok(public.redeem_invite(:'code') is null, 'الرمز المقيد ببريد آخر مرفوض');
commit;

-- ٥. المدرب يستخدم الرمز (بحروف صغيرة ومسافات).
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c', 'coach@test.local');
set local role authenticated;
select pg_temp.ok(public.redeem_invite('  ' || lower(:'code') || ' ') = 'coach', 'المدرب يدخل بالرمز الصحيح');
select pg_temp.ok(public.is_member() and not public.is_admin(), 'المدرب عضو وليس مديرًا');
select pg_temp.ok((select count(*) from public.drills) = 20, 'المدرب يرى ٢٠ تمرينًا ولا يرى المسودة');
select pg_temp.ok((select count(*) from public.drills where status = 'verified') = 0, 'لا يوجد أي تمرين موثّق');
select pg_temp.ok((select count(*) from public.templates) = 6, 'المدرب يرى ٦ قوالب');
select pg_temp.ok((select count(*) from public.members) = 1, 'المدرب يرى صفه فقط في الأعضاء');
select pg_temp.ok((select count(*) from public.invites) = 0, 'المدرب لا يرى الدعوات');
commit;

-- ٦. المدرب لا يستطيع تغيير حالة التمرين ولا دوره ولا إنشاء دعوة.
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000c', 'coach@test.local');
set local role authenticated;
with u as (update public.drills set status = 'verified', reviewer_name = 'x', reviewed_at = current_date returning 1)
select pg_temp.ok((select count(*) from u) = 0, 'المدرب لا يغيّر حالة التمرين');
commit;
do $$ begin
  perform pg_temp.as_user('00000000-0000-0000-0000-00000000000c', 'coach@test.local');
  set local role authenticated;
  begin
    update public.members set role = 'admin';
    raise exception 'FAIL: coach updated members';
  exception when insufficient_privilege then raise notice 'PASS: المدرب لا يغيّر دوره';
  end;
  begin
    perform public.create_invite(null, 1, 30, null);
    raise exception 'FAIL: coach created invite';
  exception when insufficient_privilege then raise notice 'PASS: المدرب لا ينشئ دعوات';
  end;
end $$;

-- ٧. الرمز لا يُستخدم مرتين.
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d', 'other@test.local');
set local role authenticated;
select pg_temp.ok(public.redeem_invite(:'code') is null, 'الرمز المستهلك مرفوض');
commit;

-- ٨. حد المحاولات الخاطئة.
do $$ declare i int; begin
  perform pg_temp.as_user('00000000-0000-0000-0000-00000000000e', 'brute@test.local');
  set local role authenticated;
  for i in 1..5 loop perform public.redeem_invite('SPACE-WRONG' || i); end loop;
  begin
    perform public.redeem_invite('SPACE-WRONG6');
    raise exception 'FAIL: no rate limit';
  exception when raise_exception then
    if sqlerrm = 'too_many_attempts' then raise notice 'PASS: حد المحاولات الخاطئة يعمل'; else raise; end if;
  end;
end $$;

-- ٩. المدير: «موثّق» مرفوض دون مراجع وتاريخ، ومقبول معهما.
do $$ begin
  perform pg_temp.as_user('00000000-0000-0000-0000-00000000000a', 'admin@test.local');
  set local role authenticated;
  begin
    update public.drills set status = 'verified' where number = 1;
    raise exception 'FAIL: verified without reviewer';
  exception when check_violation then raise notice 'PASS: «موثّق» يُرفض دون مراجع';
  end;
end $$;
begin;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a', 'admin@test.local');
set local role authenticated;
with u as (update public.drills set status = 'verified', reviewer_name = 'اختبار', reviewed_at = current_date where number = 1 returning 1)
select pg_temp.ok((select count(*) from u) = 1, 'المدير يوثّق مع اسم المراجع والتاريخ');
select pg_temp.ok((select count(*) from public.drills) = 21, 'المدير يرى المسودات');
select pg_temp.ok((select count(*) from public.invite_requests) = 2, 'المدير يقرأ طلبات الدعوة');
rollback;
\o
select 'ALL TESTS PASSED' as result;
