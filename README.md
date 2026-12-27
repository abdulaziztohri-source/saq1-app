# saq1-app: ملف المدرب بنظام أكواد

موقع يعمل على Netlify. صفحات المدرب والمهام والخطط والموسم والفيديوهات لا تُفتح إلا بكود صالح.

## التشغيل على Netlify
1. اربط هذا الريبو بموقع في Netlify (Import from Git). الرفع بالسحب والإفلات لا يكفي لأن الموقع يحتاج Functions.
2. من Project configuration ثم Environment variables أضف `SITE_SECRET` بالقيمة التي استلمتها، ثم أعد النشر.
3. افتح `/admin.html` وادخل بكلمة سر المدرب، وأنشئ الأكواد.

`SITE_SECRET` هو مفتاح فك تشفير المحتوى، ويعمل أيضًا كلمة سر احتياطية للمدرب. كلمة سر المدرب نفسها في `content/admin.txt` وتُرفع مشفّرة. لا تكتبه في الريبو. لو ضاع يلزم تشفير المحتوى من جديد بسر جديد.

## الأكواد
محفوظة في `codes.json` داخل Netlify Blobs (تخزين خاص بالموقع)، وليست في الريبو. شكل السجل:

```json
{ "codes": [ { "code": "NASHEEN2027", "name": "نادي", "hours": 168, "activatedAt": null, "disabled": false } ] }
```

المدة تبدأ من أول دخول. الإيقاف والتمديد والحذف تسري فورًا.

## الملفات
- `vault/`: المحتوى مشفّر بـ AES-256-GCM.
- `lib/identity.mjs`: هوية الفريق التي يبنيها كل مشترك، محفوظة برقم كوده في Netlify Blobs.
- `netlify/functions/`: `login` للدخول، `admin` للأكواد والفيديوهات، `app` للصفحات المحمية.
- لتحديث المحتوى: ضع الملفات في `content/` (مستثنى من git) ثم `SITE_SECRET=... npm run encrypt`.
- الاختبارات: `npm install && npm test`. تشغيل محلي: `SITE_SECRET=... node test/server.mjs`.
