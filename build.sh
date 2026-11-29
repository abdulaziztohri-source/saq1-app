#!/usr/bin/env bash
# يبني index.html كصفحة مستقلة من app.html (لـ GitHub Pages أو فتحها مباشرة في المتصفح)
set -e
cd "$(dirname "$0")"
{ printf '<!doctype html>\n<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>\n'; cat app.html; printf '\n</body></html>\n'; } > index.html
