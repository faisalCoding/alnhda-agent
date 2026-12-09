# مساعد كيان النهضة (alnhda-agent)

وكيل ذكاء اصطناعي يدير موقع kayanalnhda.sa بالمحادثة. مبني على Laravel Agent Kit:

- **Laravel AI SDK**: الوكيل `App\Ai\Agents\SiteManager` (Gemini افتراضيًا).
- **Laravel MCP**: يستدعي أدوات الموقع من خادم MCP في `panel.kayanalnhda.sa/mcp/site-control`. كل أداة تعدّل الموقع تنتظر موافقتك.
- **Laravel Converse**: قناتان `web` (بث مباشر) و`mobile` (استطلاع)، محميتان بتوكن Sanctum.
- **الواجهة**: كود React Native واحد (بدون Expo) في `mobile/`، يُبنى لأندرويد بـ React Native CLI وللمتصفح بـ react-native-web، ويُقدَّم على `/`.

## الخادم

```bash
composer install --no-dev --optimize-autoloader
cp .env.example .env && php artisan key:generate
# ضع GEMINI_API_KEY و SITE_CONTROL_MCP_TOKEN في .env
#   التوكن من الموقع: php artisan site-control:token
php artisan migrate --force
(cd mobile && npm ci && npm run build:web)   # نسخة الويب إلى public/app
php artisan config:cache && php artisan route:cache
php artisan agent:user you@example.com --name="الاسم" --password="كلمة-مرور-طويلة"
```

يحتاج الرد عاملَ طوابير يعمل دائمًا: `php artisan queue:work --tries=1 --timeout=120`.

الاختبارات: `php artisan test --compact`.

## تطبيق أندرويد (mobile/)

المتطلبات: Node 22+، JDK 17، Android Studio مع Android SDK (ومتغير `ANDROID_HOME`).

```bash
cd mobile
npm install
npx react-native run-android        # تشغيل على هاتف موصول أو محاكي
```

عنوان الخادم في `mobile/src/config.ts`.

### بناء APK للتوزيع

1. أنشئ مفتاح توقيع مرة واحدة واحفظه خارج المستودع:
   ```bash
   keytool -genkeypair -v -storetype PKCS12 -keystore alnhda-release.keystore -alias alnhda -keyalg RSA -keysize 2048 -validity 10000
   ```
2. انسخه إلى `mobile/android/app/` (ملفات `*.keystore` مستثناة من git) وأضف إلى `~/.gradle/gradle.properties`:
   ```
   ALNHDA_UPLOAD_STORE_FILE=alnhda-release.keystore
   ALNHDA_UPLOAD_KEY_ALIAS=alnhda
   ALNHDA_UPLOAD_STORE_PASSWORD=...
   ALNHDA_UPLOAD_KEY_PASSWORD=...
   ```
3. ابنِ:
   ```bash
   cd mobile/android && ./gradlew assembleRelease
   ```
   الملف الناتج: `mobile/android/app/build/outputs/apk/release/app-release.apk`.

بدون المفتاح يُوقَّع الإصدار بمفتاح التطوير، وهذا يكفي للتجربة فقط.

فحوصات التطبيق: `npm run lint && npm run typecheck && npm test`.

### نسخة الويب

نفس الكود يُبنى للمتصفح: `cd mobile && npm run build:web` (يكتب إلى `public/app`). الملفات الخاصة بالويب تنتهي بـ `.web.ts` (التخزين في المتصفح، واتصال البث `web`)، وملفات الهاتف بدونها (Keystore، واتصال `mobile`).
