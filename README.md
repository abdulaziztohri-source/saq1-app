# saq1-app: ملف المدرب بنظام أكواد

موقع يعمل على Netlify. صفحات المدرب والمهام والموسم والفيديوهات لا تُفتح إلا بكود صالح.

## التشغيل على Netlify
1. اربط هذا الريبو بموقع في Netlify (Import from Git). الرفع بالسحب والإفلات لا يكفي لأن الموقع يحتاج Functions.
2. من Project configuration ثم Environment variables أضف `SITE_SECRET` بالقيمة التي استلمتها، ثم أعد النشر.
3. افتح `/admin.html` وادخل بنفس القيمة، وأنشئ الأكواد.

`SITE_SECRET` هو كلمة سر المدرب ومفتاح فك تشفير المحتوى معًا. لا تكتبه في الريبو. لو ضاع يلزم تشفير المحتوى من جديد بسر جديد.

## الأكواد
محفوظة في `codes.json` داخل Netlify Blobs (تخزين خاص بالموقع)، وليست في الريبو. شكل السجل:

```json
{ "codes": [ { "code": "NASHEEN2027", "name": "نادي", "hours": 168, "activatedAt": null, "disabled": false } ] }
```

المدة تبدأ من أول دخول. الإيقاف والتمديد والحذف تسري فورًا.

## الملفات
- `vault/`: المحتوى مشفّر بـ AES-256-GCM.
- `netlify/functions/`: `login` للدخول، `admin` للأكواد والفيديوهات، `app` للصفحات المحمية.
- لتحديث المحتوى: ضع الملفات في `content/` (مستثنى من git) ثم `SITE_SECRET=... npm run encrypt`.
- الاختبارات: `npm install && npm test`. تشغيل محلي: `SITE_SECRET=... node test/server.mjs`.
