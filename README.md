# ورشة | Warsha

**ورشة** صفحة ويب عربية تعرض تطبيقات أندرويد وروابط تنزيلها ومعلومات الإصدار. الواجهة مبنية بملفات ويب ثابتة وتدعم اتجاه RTL.

## المزايا

- عرض التطبيقات وإصداراتها من ملف بيانات.
- روابط تنزيل مباشرة من إصدارات GitHub.
- واجهة عربية متجاوبة مع الوضع الفاتح والداكن.

## التشغيل محلياً

يمكن فتح `index.html` مباشرة في المتصفح أو تشغيل خادم ملفات ثابتة من جذر المستودع:

```sh
python3 -m http.server 8000
```

ثم افتح `http://localhost:8000`.

## English

**Warsha** is an Arabic web page for presenting Android apps, release information, and download links. It uses static web files and supports right-to-left layout.

- Lists apps and release details from a data file.
- Links directly to GitHub release downloads.
- Responsive interface with light and dark themes.

Run locally with `python3 -m http.server 8000` from the repository root, then open `http://localhost:8000`.
