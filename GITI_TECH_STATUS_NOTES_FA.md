# GITI Technology page — source/status notes (FA)

این صفحه از فایل GITI_IMPORTANT_FOR_AI_v2.zip ساخته شده است؛ نه از قابلیت‌های عمومی یا تصویرسازی فرضی.

## منابع اصلی بررسی‌شده
- `docs/Product/GITI_DOCUMENTATION.html` — فهرست قابلیت‌های محصول، SPARK، PHONE، MAGIC، LFO، Sequencer و Artist editions.
- `docs/AUDIO_ENGINE_AUDIT_2026-10-02.md` — نتایج ممیزی صوتی، Buildها و محدوده تست‌ها.
- `docs/Audit/GAP_REGISTER_STATUS_v2_1.md` و `docs/Audit/GAP_AUDIT.md` — موارد موجود، ناقص و نیازمند بررسی.
- `docs/Engine/GENESIS_ENGINES.md` و `Source/Engines/GenesisBank.h` — فهرست موتورهای Genesis و محدودیت‌های آن‌ها.
- `CHANGES_v91.md` و `CHANGES_v92.md` — سنسورهای موبایل، مسیر دوربین، ۱۲ محور، Learn Mode و آخرین تغییرات Gesture.
- `gesture_engine/mapping.py`, `gesture_engine/hub.py`, `gesture_engine/phone_hands.py`, `gesture_engine/learn.py` — schema نگاشت، سنسورها، Landmarkها و ذخیره Learn Mode.
- `integrations/giti-creative-intelligence/README.md` و `server.py` — وضعیت Gateway هوش خلاق.

## سطح وضعیت‌ها در سایت
- «کد و ماژول موجود»: کد/مستندات مشخص در بسته وجود دارد؛ به معنی تأیید کامل روی دستگاه نهایی نیست.
- «نمونه / نیازمند تست دستگاه»: منطق یا مسیر پروتکل و تست آفلاین موجود است؛ تست واقعی موبایل، Wi-Fi یا DAW هنوز کامل نیست.
- «نقشه توسعه»: ایده یا مسیر آینده است؛ محصول آماده یا تولیدشده محسوب نمی‌شود.
- «تأیید نشده / شکاف»: ممیزی پروژه قابلیت را در نسخه بررسی‌شده تأیید نکرده است.

## تست‌هایی که در این محیط اجرا شد
فرمان:
`python -m unittest test_source test_engine test_hub test_sensors test_phonecam test_seqfields test_gesture_core -v`

نتیجه: ۸۰ تست در ۷ مجموعه اجرا شد؛ همگی PASS.
این‌ها تست‌های آفلاین/واحد هستند و تست گوشی واقعی، مرورگر MediaPipe، اتصال زنده به پلاگین در DAW، latency روی Wi-Fi یا شنیدن نهایی صدا را اثبات نمی‌کنند.

## مواردی که نباید در تبلیغات به‌عنوان آماده فروخته شوند
- GITI BAND، RING، WATCH، GLOVE، VEST، HEADPHONES، SHOES و سایر پوشیدنی‌ها.
- اتصال کامل و اعتبارسنجی نهایی Motion/Camera روی گوشی و پلاگین زنده.
- Flexible FX Graph / Parallel Send-Return routing.
- MSEG، Envelope Follower و Audio-rate Modulation.
- SALEK Signature Engine مستقل.
- Neural Genesis با وزن آموزش‌دیده.
- Persian quarter-tone Gesture scales و رفتار کامل گوشه/تحریر ایرانی.
- AI image/music/voice/video-editing modules؛ در Gateway موجود، Text-to-Video و status هستند و سایر ماژول‌ها Planned گزارش شده‌اند.
- CPU/DAW profiling و release hardening کامل.

## حفاظت اطلاعات
این وب‌سایت فایل `GITI_IMPORTANT_FOR_AI_v2.zip` یا فایل خصوصی `release/passwords_PRIVATE.txt` را منتشر نمی‌کند. فقط توضیحات فنی و وضعیت‌های غیرمحرمانه در صفحه فناوری استفاده شده‌اند.
