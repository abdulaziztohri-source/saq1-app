#!/usr/bin/env bash
# يشغّل الترحيل والبيانات الأولية واختبارات الصلاحيات على Postgres محلي (ليس Supabase).
# الاستخدام: bash supabase/tests/run_local.sh   (يتطلب psql وصلاحية إنشاء قاعدة بيانات)
set -euo pipefail
cd "$(dirname "$0")/.."
DB=${DB:-spaceplus_test}
PSQL=${PSQL:-psql}
$PSQL -q -d postgres -c "drop database if exists $DB" -c "create database $DB"
$PSQL -q -v ON_ERROR_STOP=1 -d "$DB" -f tests/local_stub.sql
$PSQL -q -v ON_ERROR_STOP=1 -d "$DB" -f migrations/20261204000001_init.sql
$PSQL -q -v ON_ERROR_STOP=1 -d "$DB" -f seed.sql
$PSQL -q -v ON_ERROR_STOP=1 -d "$DB" -f tests/rls_test.sql
