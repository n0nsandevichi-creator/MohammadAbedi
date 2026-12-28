# ARCHITECTURE.md — نقشه کامل معماری و قوانین

**نسخه:** 4.3.2  
**تاریخ:** 2026-12-26  
**وضعیت:** نسخه اجرایی مرجع؛ شروع پیاده‌سازی فقط پس از عبور از چک‌لیست پذیرش بخش ۳۷  
**مبنای تغییر:** حفظ ۳۶ بخش نسخه 4.3.1 و افزودن تصمیم‌های اجرایی قطعی، ماتریس Recovery و معیارهای پذیرش بخش ۳۷.

---

## فهرست

1. قوانین بنیادین
2. ساختار پوشه‌ها
3. قرارداد رویدادها
4. EventBus
5. Saga / Coordinator
6. Summary Core
7. دقت محاسبات
8. i18n
9. امنیت
10. ذخیره‌سازی و Multi-tenant
11. Schema Migration
12. پشتیبان‌گیری و بازیابی
13. Sync Protocol
14. Import / Export
15. Observability
16. Plugins
17. نقشه راه ۱۶ فازی
18. تست
19. قوانین تحویل
20. قوانین غیرقابل مذاکره
21. تفکیک‌ها و رفع تناقض‌ها
22. Saga Failure Handling
23. Retention Policies
24. Error Codes
25. Container و Service Registration
26. PWA و Service Worker
27. Storage Adapters
28. Logger
29. Currency Base Unit
30. i18n Fallback
31. Payload رویدادها
32. چک‌لیست سازگاری
33. قوانین Commit Message
34. Onboarding Flow
35. Multi-branch
36. Permissions Matrix
37. تصمیم‌های نهایی اجرایی و معیارهای پذیرش

---

# بخش ۱ — قوانین بنیادین

## ۱.۱ قانون وابستگی (Dependency Rule)

معماری به چهار ناحیه تقسیم می‌شود: Core، Modules، UI و Plugins. وابستگی باید یک‌طرفه، قابل ردیابی و بدون چرخه باشد.

| لایه | مسئولیت | وابستگی مجاز |
|---|---|---|
| `core/**` | زیرساخت عمومی و مستقل از دامنه | فقط قراردادها و سرویس‌های Core؛ بدون import از Modules یا Plugins |
| `modules/**` | منطق دامنه و کاربردهای کسب‌وکار | Core و قراردادهای عمومی؛ ارتباط با ماژول دیگر از طریق EventBus یا API ثبت‌شده در Container |
| `*-ui.js` | نمایش و تعامل کاربر | فقط public API همان ماژول و سرویس‌های UI عمومی |
| `plugins/**` | قابلیت توسعه‌پذیر و سفارشی | Core API و قرارداد Plugin؛ بدون import مستقیم از فایل داخلی ماژول‌ها |
| `assets/**` | منابع نمایشی و ترجمه | بدون منطق دامنه و بدون دسترسی مستقیم به Storage |

قوانین سخت:

- Core هرگز از `modules/**` یا `plugins/**` import نمی‌کند.
- وابستگی Core به Core مجاز است، مشروط به اینکه وابستگی از طریق قرارداد مشخص و بدون چرخه باشد. در مواردی که نیاز به پیاده‌سازی قابل تعویض وجود دارد، از DI استفاده می‌شود.
- Module به Module import مستقیم ندارد. ارتباط بین ماژول‌ها فقط از طریق EventBus، قرارداد عمومی ثبت‌شده در Container یا API عمومی ماژول انجام می‌شود.
- UI فقط از public API ماژول خودش استفاده می‌کند و مجاز نیست مستقیماً Storage یا جدول‌های ماژول دیگر را تغییر دهد.
- Plugin به فایل داخلی ماژول دسترسی ندارد. برای تعامل با دامنه‌ها باید از API عمومیِ مجاز و ثبت‌شده استفاده کند؛ Plugin نمی‌تواند قواعد امنیتی یا مالی Core را دور بزند.
- هر ماژول دارای `index.js` به‌عنوان public API است.
- import از ماژول دیگر فقط از `index.js` آن ماژول مجاز است؛ import مستقیم از مسیر داخلی ممنوع است.
- هیچ ماژولی نباید از DOM، UI یا Plugin برای اجرای منطق دامنه‌ای استفاده کند.
- وابستگی چرخه‌ای در زمان lint/build خطا محسوب می‌شود.

## ۱.۲ پنج قانون طلایی

1. محاسبات پولی، تبدیل واحد پول، مالیات، تخفیف و گرد کردن فقط از `core/calculation/calculator.js` عبور می‌کنند.
2. ایجاد، اصلاح، ابطال و برگشت هر سند مالی فقط از `core/transaction/coordinator.js` و Saga ثبت‌شده انجام می‌شود.
3. نوشتن Summary فقط توسط `core/summary_core` انجام می‌شود؛ ماژول‌ها صرفاً تعریف و ثبت Summary و قواعد Projection را ارائه می‌کنند.
4. تمام متن‌های قابل مشاهده برای کاربر از `i18n.t(key)` دریافت می‌شوند؛ متن نمایشی hardcode ممنوع است.
5. ترجمه‌ها در فایل‌های `assets/i18n/*.json` نگهداری می‌شوند. کد نباید به زبان یا جهت نوشتار خاص وابسته باشد.

## ۱.۳ قوانین نام‌گذاری

- فایل JavaScript: `snake_case.js`، به‌جز فایل‌های استاندارد ابزارها که نام قراردادی خود را دارند.
- کلاس: `PascalCase`.
- متغیر و متد: `camelCase`.
- رویداد: `namespace.action` و به‌صورت ثابت در `core/event_bus/events.js`.
- کلید Storage و شناسه ماژول: `snake_case`.
- نام Summary: `snake_case`.
- نام Saga در Registry و `coordinator.run`: `UPPER_SNAKE_CASE`؛ نام ذخیره‌شده در Journal به‌صورت `saga_name`.
- کد خطا: `AREA_NNN` مانند `CALC_001`.
- شناسه رکورد: شناسه یکتا و پایدار؛ برای رکوردهای تولیدشده در چند دستگاه از UUID یا شناسه‌ای با احتمال برخورد ناچیز استفاده شود.

## ۱.۴ قوانین سبک کد

- تورفتگی: ۲ فاصله.
- نقطه‌ویرگول: الزامی.
- کوتیشن تک: ترجیحی.
- انکودینگ: UTF-8 بدون BOM.
- خط پایان: LF.
- کد باید با ESLint و Prettier هماهنگ باشد.
- استفاده از `eval`, `new Function` و اجرای کد دریافتی از کاربر ممنوع است.
- خطاها باید دارای code، message قابل ترجمه و context امن باشند؛ اطلاعات حساس نباید در log ثبت شود.

## ۱.۵ قوانین ساخت (Build)

- هیچ فیلتر زبان، کاراکتر، اسکریپت یا حذف غیر ASCII در Build مجاز نیست.
- تمام متن‌های UTF-8، نمادها، ارقام و زبان‌ها باید بدون تغییر حفظ شوند.
- minification نباید محتوای ترجمه یا داده‌های متنی را خراب کند.
- Build باید فایل‌های ترجمه را از نظر JSON معتبر، کلیدهای ضروری و placeholderهای سازگار بررسی کند.
- Build موفق به‌تنهایی به معنی صحت مالی نیست؛ تست‌های unit، integration و migration نیز باید پاس شوند.

---

# بخش ۲ — ساختار پوشه‌ها (با توضیح)

ساختار زیر ساختار مرجع پروژه است. فایل‌هایی که در فازهای بعدی فعال می‌شوند از ابتدا می‌توانند در ساختار مستند باشند، اما تا زمان پیاده‌سازی نباید به‌عنوان قابلیت آماده معرفی شوند.

```text
deepseekcode/
│
├── app.js                              # Composition Root در ریشه؛ ساخت محیط، ثبت سرویس‌ها و اجرای bootstrap
├── index.html                          # تنها HTML اصلی SPA
├── package.json                        # وابستگی‌ها و scriptها
├── package-lock.json                   # نسخه دقیق وابستگی‌ها
├── manifest.json                       # تعریف نصب‌پذیری PWA
├── sw.js                               # Service Worker؛ فعال‌سازی طبق فاز ۱۶
├── vite.config.js                      # تنظیمات Vite و code splitting
├── eslint.config.js                    # قواعد lint
├── .prettierrc                         # قالب‌بندی
├── .gitignore
├── README.md
│
├── assets/
│   ├── css/
│   │   ├── base.css                     # reset، متغیرها و قواعد پایه
│   │   ├── themes.css                   # تم‌ها و رنگ‌ها
│   │   ├── layout.css                   # چیدمان و responsive
│   │   ├── components.css               # اجزای عمومی UI
│   │   └── animations.css               # انیمیشن‌های غیرضروری و قابل کاهش
│   ├── fonts/                           # فونت‌های مجاز و دارای مجوز
│   ├── icons/                           # آیکون‌ها و spriteها
│   ├── js/                              # اسکریپت عمومی بدون منطق دامنه
│   └── i18n/
│       ├── en.json
│       ├── fa.json
│       ├── ar.json
│       ├── zh.json
│       ├── tr.json
│       ├── fr.json
│       ├── ru.json
│       ├── es.json
│       ├── de.json
│       └── hi.json
│
├── core/
│   ├── audit_log/
│   │   ├── audit_log.js                 # ثبت append-only
│   │   └── chain.js                     # زنجیره هش و بررسی تمامیت
│   ├── auto_backup/
│   │   └── auto_backup.js               # زمان‌بندی Snapshot محلی
│   ├── cache/
│   │   └── cache.js                     # Cache عمومی با TTL و invalidation
│   ├── calculation/
│   │   ├── calculator.js                # تنها مرجع محاسبات پولی
│   │   ├── currency_format.js            # نمایش و قالب‌بندی واحد پول
│   │   └── rounding.js                   # سیاست گرد کردن
│   ├── container/
│   │   └── container.js                 # DI و مدیریت چرخه عمر سرویس
│   ├── data_validation/
│   │   └── data_validation.js           # اعتبارسنجی ساختاری و دامنه‌ای
│   ├── error_handler/
│   │   ├── error_handler.js              # نرمال‌سازی و گزارش خطا
│   │   └── codes.js                      # کدهای ثابت خطا
│   ├── event_bus/
│   │   ├── event_bus.js                  # pub/sub و dispatch
│   │   ├── events.js                     # نام رویدادها
│   │   ├── event_envelope.js             # اعتبارسنجی envelope
│   │   ├── outbox.js                     # رویدادهای پایدار خروجی
│   │   └── inbox.js                      # dedupe رویدادهای ورودی
│   ├── i18n/
│   │   ├── i18n.js                       # t، setLang، load، dir
│   │   └── fallback.js                   # زنجیره fallback
│   ├── logger/
│   │   └── logger.js                     # debug/info/warn/error
│   ├── registry/
│   │   └── registry.js                   # ثبت metadata و dependency graph
│   ├── schema_migration/
│   │   ├── schema_migration.js           # اجرای migration
│   │   └── migration_journal.js          # وضعیت و checkpoint migration
│   ├── security/
│   │   ├── encryption.js                 # AES-GCM و envelope encryption
│   │   ├── key_manager.js                # ساخت، wrap، unwrap و چرخش کلید
│   │   ├── hash.js                       # هش و canonical digest
│   │   ├── password.js                   # password hashing/KDF
│   │   ├── token.js                      # session/token
│   │   ├── sanitize.js                   # پاک‌سازی ورودی‌های نمایشی
│   │   ├── rate_limit.js                 # محدودیت تلاش
│   │   ├── csrf.js                       # کنترل CSRF در محیط دارای backend
│   │   └── policy.js                     # سیاست‌های امنیتی و deny-by-default
│   ├── storage/
│   │   ├── storage.js                     # قرارداد Storage
│   │   ├── schema.js                      # تعریف object store و indexها
│   │   ├── key_codec.js                   # کلید مرکب tenant/branch
│   │   ├── snapshot.js                    # snapshot/restore/list
│   │   └── adapters/
│   │       ├── indexeddb.js               # adapter مرورگر
│   │       ├── memory.js                  # adapter تست
│   │       ├── rest.js                    # آینده: backend
│   │       └── sqlite.js                  # آینده: موبایل/Capacitor
│   ├── summary_core/
│   │   ├── summary_core.js                # موتور Projection و delta
│   │   ├── summary_registry.js             # ثبت Summaryها
│   │   ├── summary_builder.js              # بازسازی کامل
│   │   ├── summary_setup.js                # ثبت اولیه
│   │   └── processed_events.js             # جلوگیری از اعمال مجدد event
│   ├── tenant_interface.js                # interface حل tenant جاری
│   ├── theme/
│   │   └── theme.js                       # interface تم
│   ├── transaction/
│   │   ├── coordinator.js                 # اجرای Saga
│   │   ├── saga_registry.js                # تعریف مراحل Saga
│   │   ├── saga_journal.js                 # journal پایدار
│   │   ├── saga_lock.js                    # claim/lock اجرای Saga
│   │   └── saga_setup.js                   # ثبت Sagaها
│   └── validator/
│       └── validator.js                   # اعتبارسنجی عمومی
│
├── modules/
│   ├── identity/
│   │   ├── index.js
│   │   ├── tenant/tenant_context.js
│   │   ├── permissions/permissions.js
│   │   ├── roles/roles.js
│   │   ├── users/users.js
│   │   ├── onboarding/onboarding.js
│   │   └── settings/
│   │       ├── settings.js
│   │       └── theme.js
│   ├── data/
│   │   ├── index.js
│   │   ├── currencies/{currencies.js,currencies-ui.js}
│   │   ├── customer_prices/{customer_prices.js,customer_prices-ui.js}
│   │   ├── customers/{customers.js,customers-ui.js}
│   │   ├── products/{products.js,products-ui.js}
│   │   ├── raw_materials/{raw_materials.js,raw_materials-ui.js}
│   │   ├── suppliers/{suppliers.js,suppliers-ui.js}
│   │   ├── units/{units.js,units-ui.js}
│   │   └── whiteboard/{whiteboard.js,whiteboard-ui.js}
│   ├── calculation/
│   │   ├── index.js
│   │   ├── customer_ledger/customer_ledger.js
│   │   └── fingerprint/fingerprint.js
│   ├── operations/
│   │   ├── index.js
│   │   ├── calendar_events/{calendar_events.js,calendar_events-ui.js}
│   │   ├── cheques/{cheques.js,cheques-ui.js}
│   │   ├── invoices/{invoices.js,invoices-ui.js}
│   │   ├── payments/{payments.js,payments-ui.js}
│   │   ├── purchases/{purchases.js,purchases-ui.js}
│   │   ├── returns/{returns.js,returns-ui.js}
│   │   └── stage_recorder/{stage_recorder.js,stage_recorder-ui.js}
│   ├── finance/
│   │   ├── index.js
│   │   ├── cost_defaults/cost_defaults.js
│   │   ├── discount/discount.js
│   │   ├── expenses/{expenses.js,expenses-ui.js}
│   │   ├── invoice_costs/invoice_costs.js
│   │   └── tax/tax.js
│   ├── inventory/
│   │   ├── index.js
│   │   ├── barcode/barcode.js
│   │   ├── inventory/{inventory.js,inventory-ui.js}
│   │   ├── production_formula/production_formula.js
│   │   ├── stock_transfer/stock_transfer.js
│   │   └── stocktake/stocktake.js
│   ├── pos/
│   │   ├── index.js
│   │   ├── pos/{pos.js,pos-ui.js}
│   │   ├── cash_register/{cash_register.js,cash_register-ui.js}
│   │   └── bank_accounts/{bank_accounts.js,bank_accounts-ui.js}
│   ├── reports/
│   │   ├── index.js
│   │   ├── reporter/reporter.js
│   │   ├── reports_advanced/reports_advanced.js
│   │   ├── dashboard/dashboard.js
│   │   ├── visualization/visualization.js
│   │   └── print_pdf/print_pdf.js
│   ├── rules/
│   │   ├── index.js
│   │   ├── rules/rules.js
│   │   └── custom_rules/custom_rules.js
│   ├── communication/
│   │   ├── index.js
│   │   ├── sms/sms.js
│   │   ├── social_messaging/social_messaging.js
│   │   ├── share_link/share_link.js
│   │   └── portal/portal.js
│   ├── sync/
│   │   ├── index.js
│   │   └── sync/sync.js
│   └── extra/
│       ├── index.js
│       ├── io/{import_mapper.js,attachments.js,invoice_printer.js,receipt_printer.js}
│       ├── notification/{alerts.js,reminders.js,notifications.js}
│       ├── ui_helpers/{loader.js,shortcuts.js,voice_input.js}
│       ├── ops/{forecast.js,reconciliation.js,invoice_correction.js,multi_branch.js,pre_registration.js,license.js}
│       └── legacy_import/legacy_import.js
│
├── plugins/
│   ├── README.md
│   ├── registry.js                      # ثبت metadata، وضعیت و نسخه Pluginها
│   ├── loader.js                        # اعتبارسنجی، ترتیب و بارگذاری Pluginها
│   ├── _template/
│   │   ├── index.js
│   │   └── manifest.json
│   └── <plugin_name>/
│       ├── index.js
│       └── manifest.json
│
├── docs/
│   ├── ARCHITECTURE.md
│   ├── RULES.md
│   ├── ROADMAP.md
│   ├── MODULES.md
│   ├── SYNC_PROTOCOL.md
│   ├── IMPORT_EXPORT.md
│   └── SECURITY.md
│
└── tests/
    ├── unit/
    ├── integration/
    ├── e2e/
    ├── migration/
    ├── concurrency/
    ├── recovery/
    └── fixtures/
```

### ۲.۱ قرارداد هر ماژول

هر ماژول باید حداقل `index.js`، تابع `register(container)` و در صورت نیاز `unregister(container)` داشته باشد. فایل‌های UI در صورت وجود از منطق دامنه جدا می‌مانند. هر ماژول باید موارد زیر را مستند کند:

- مسئولیت و مرز دامنه؛
- API عمومی و سرویس‌هایی که ثبت می‌کند؛
- رویدادهایی که منتشر یا مصرف می‌کند؛
- object storeها و indexهای موردنیاز؛
- Summaryهایی که تعریف می‌کند؛
- Sagaهایی که ثبت می‌کند؛
- مجوزهای لازم؛
- migrationها و تست‌های مربوط.

### ۲.۲ قرارداد app.js

`app.js` در ریشه پروژه قرار دارد و نقش **Composition Root** را دارد؛ این فایل بخشی از `core/**` نیست و بنابراین import کردن public entry pointهای Core و Modules در آن نقض Dependency Rule محسوب نمی‌شود. `app.js` فقط bootstrap و اتصال اجزا را مدیریت می‌کند؛ منطق دامنه، محاسبات مالی یا تغییر مستقیم رکوردها در آن ممنوع است.

ترتیب قطعی bootstrap در بخش ۳۷.۱۲ تعریف شده است. هیچ UI عملیاتی پیش از پایان بررسی schema، migration و recovery نمایش داده نمی‌شود؛ در این فاصله فقط splash/loading و در صورت نیاز صفحه خطای بازیابی نمایش داده می‌شود.

---

# بخش ۳ — قرارداد رویدادها (namespace.action)

رویدادها پیام تغییر وضعیت هستند؛ رویداد جایگزین منبع اصلی داده نیست. داده قطعی مالی در سند/دفتر ثبت می‌شود و رویداد برای انتشار تغییر و به‌روزرسانی Projectionها به کار می‌رود.

## ۳.۱ فهرست رویدادها

| رویداد | ناشر | مصرف‌کننده‌های معمول |
|---|---|---|
| `invoice.created` | operations/invoices | inventory، customer_ledger، summary_core، audit_log |
| `invoice.cancelled` | operations/invoices | inventory، customer_ledger، summary_core، audit_log |
| `invoice.corrected` | extra/ops/invoice_correction | ledger، inventory، summary_core، audit_log |
| `payment.received` | operations/payments | customer_ledger، cash/bank، summary_core، audit_log |
| `payment.made` | operations/payments | supplier ledger، cash/bank، summary_core |
| `cheque.registered` | operations/cheques | reminders، alerts، audit_log |
| `cheque.settled` | operations/cheques | cash/bank، ledger، audit_log |
| `cheque.cancelled` | operations/cheques | reminders، audit_log |
| `return.created` | operations/returns | inventory، ledger، summary_core، audit_log |
| `purchase.created` | operations/purchases | inventory، supplier ledger، invoice_costs، tax_summary |
| `stock.moved` | inventory | inventory_summary، audit_log، alerts |
| `stock.adjusted` | inventory | inventory_summary، audit_log |
| `stocktake.done` | inventory/stocktake | inventory_summary، alerts، audit_log |
| `transfer.done` | inventory/stock_transfer | inventory_summary، audit_log |
| `expense.recorded` | finance/expenses | expenses_summary، dashboard، audit_log |
| `customer.created` | data/customers | customers_summary، audit_log |
| `customer.updated` | data/customers | audit_log |
| `customer.archived` | data/customers | customers_summary، audit_log |
| `product.created` | data/products | summary_core، audit_log |
| `supplier.created` | data/suppliers | summary_core، audit_log |
| `user.created` | identity/users | audit_log |
| `price.changed` | data/customer_prices | reports_cache، audit_log |
| `summary.updated` | summary_core | dashboard، reports_cache، visualization |
| `transaction.failed` | coordinator | error_handler، audit_log، notification |
| `backup.completed` | auto_backup | notification، settings |
| `sync.conflict` | sync | error_handler، notification، audit_log |

نام‌های قدیمی مانند `customer.removed` در صورت نیاز به سازگاری با داده‌های قدیمی به‌عنوان alias نسخه‌دار پشتیبانی می‌شوند؛ حذف فیزیکی مشتری در سیستم مالی توصیه نمی‌شود و به‌جای آن `archived` استفاده می‌شود.

## ۳.۲ Envelope اجباری

تمام رویدادهای پایدار باید در یک envelope استاندارد قرار گیرند:

```js
{
  event_id: 'uuid',
  event_name: 'invoice.created',
  schema_version: 1,
  tenant_id: 'tenant-id',
  branch_id: 'branch-id',
  entity_type: 'invoice',
  entity_id: 'invoice-id',
  entity_version: 1,
  occurred_at: '2026-12-26T10:00:00.000Z',
  recorded_at: '2026-12-26T10:00:00.010Z',
  correlation_id: 'uuid',
  causation_id: null,
  actor_id: 'user-id',
  device_id: 'device-id',
  payload: {}
}
```

- `event_id` در کل سامانه یکتا و ثابت است.
- `tenant_id` و برای داده شعبه‌ای `branch_id` الزامی‌اند.
- `entity_version` برای تشخیص ترتیب نسخه‌ها استفاده می‌شود.
- `occurred_at` زمان رخداد کسب‌وکار و `recorded_at` زمان ثبت در دستگاه است؛ این دو قابل جایگزینی نیستند.
- `correlation_id` رویدادهای یک جریان کاری را به هم مرتبط می‌کند.
- `causation_id` رویداد یا فرمانی را که باعث این رویداد شده مشخص می‌کند.
- payload باید برای مصرف‌کننده قابل اعتبارسنجی و دارای `schema_version` باشد.

## ۳.۳ قواعد انتشار

- رویداد مالی فقط پس از commit موفق تغییر منبع اصلی منتشر می‌شود.
- ثبت تغییر دامنه و Outbox مربوط به آن باید در یک تراکنش محلی اتمیک انجام شود.
- تحویل رویداد at-least-once است؛ مصرف‌کننده باید dedupe داشته باشد. ادعای exactly-once delivery ممنوع است؛ هدف، exactly-once effect از طریق شناسه پایدار و dedupe است.
- رویدادهای ناموفق در Outbox باقی می‌مانند و با retry کنترل‌شده دوباره ارسال می‌شوند.
- افزودن یا تغییر رویداد باید در `events.js`، این جدول، بخش ۳۱ و تست قرارداد رویداد منعکس شود.

---

# بخش ۴ — EventBus

## ۴.۱ API

```js
bus.on(eventName, handler, { once: false, priority: 100 });
bus.off(eventName, handler);
bus.emit(eventName, envelope);
await bus.emitAsync(eventName, envelope);
```

## ۴.۲ رفتار اجرایی

- `emit` برای پیام‌های درون‌حافظه‌ای غیرحساس و غیرمالی است.
- `emitAsync` handlerهای مستقل را با ترتیب شروع deterministic (priority و ترتیب ثبت) اجرا می‌کند و منتظر نتیجه همه آن‌ها می‌ماند؛ قرارداد نتیجه آن معادل `Promise.allSettled` و مطابق بخش ۳۷.۹ است. این API به‌تنهایی تضمین پایداری یا اتمی بودن نمی‌دهد.
- ترتیب handlerها بر اساس `priority` صعودی و سپس ترتیب ثبت است؛ مقدار پیش‌فرض ۱۰۰.
- `once` پس از اولین اجرای handler، آن را حذف می‌کند.
- هر handler در مرز خطای مستقل اجرا می‌شود؛ شکست یک handler نباید سایر handlerهای مستقل را بی‌دلیل متوقف کند.
- خطای handler به صف خطای داخلی/Logger گزارش می‌شود. EventBus نباید هنگام خطای handler، همان مسیر را به‌صورت بازگشتی با `transaction.failed` صدا بزند و چرخه ایجاد کند.
- خطاهای مربوط به پردازش رویداد از طریق `event.handler_failed` یا گزارش داخلی ثبت می‌شوند؛ رویداد خطا نباید خودش وارد همان handler ناموفق شود. محدودیت عمق زنجیره و قاعده عدم تولید خطای ثانویه در بخش ۳۷.۳ الزامی است.
- EventBus در حافظه برای dispatch سریع است؛ Outbox/Inbox پایدار مسئول دوام رویدادها هستند.
- اجرای handler باید idempotent باشد؛ handler نباید صرفاً به ترتیب رسیدن پیام‌ها اعتماد کند.
- handler طولانی نباید صف سراسری همه رویدادها را مسدود کند. صف‌های مستقل بر اساس aggregate یا partition قابل استفاده‌اند.

## ۴.۳ Outbox و Inbox

- Outbox در همان IndexedDB transaction تغییر دامنه ثبت می‌شود.
- Dispatcher رویدادهای pending را می‌خواند، ارسال می‌کند و فقط پس از دریافت تأیید معتبر وضعیت را تغییر می‌دهد.
- Inbox با `event_id` یکتا از اعمال مجدد جلوگیری می‌کند.
- شکست موقت با backoff و سقف تلاش کنترل می‌شود؛ پس از سقف، پیام به وضعیت نیازمند بررسی منتقل می‌شود، نه حذف.

---

# بخش ۵ — Saga / Coordinator

## ۵.۱ API

```js
const result = await coordinator.run('INVOICE_CREATE', payload, {
  idempotencyKey: commandId,
  tenantId,
  branchId,
  actorId
});
```

`coordinator.run` تنها درگاه اجرای عملیات مالی و عملیات چندمرحله‌ای حساس است. هر فرمان باید مجوز، tenant، branch، اعتبار payload و idempotency را پیش از اجرا بررسی کند.

## ۵.۲ ماشین وضعیت Saga

وضعیت‌های مجاز:

- `created`: فرمان ثبت شده ولی اجرا آغاز نشده است.
- `running`: Saga در حال اجراست.
- `step_pending`: قصد اجرای یک مرحله در Journal ثبت شده است.
- `step_done`: نتیجه مرحله ثبت شده است.
- `compensating`: مراحل جبرانی در حال اجرا هستند.
- `compensation_failed`: جبران با شکست مواجه شده است.
- `done`: تمام مراحل موفق شده‌اند.
- `failed`: Saga بدون نیاز به جبران یا پس از جبران کامل شکست خورده است.
- `manual_review`: وضعیت مبهم یا نیازمند تصمیم اپراتور است.

هر انتقال وضعیت باید در Journal ثبت شود و انتقال نامعتبر رد شود.

## ۵.۳ قواعد اجرای مرحله

1. Saga با `saga_id` و `idempotency_key` پایدار ایجاد می‌شود.
2. پیش از هر مرحله، رکورد intent شامل `step_id`، شماره مرحله، ورودی canonical، وضعیت و کلید idempotency مرحله ثبت می‌شود.
3. عملیات محلی هر مرحله باید کوتاه و اتمیک باشد؛ تراکنش IndexedDB نباید در طول کل Saga باز بماند.
4. تغییر سند دامنه، نسخه aggregate و Outbox مرتبط باید در همان تراکنش محلی انجام شوند.
5. پس از اتمام do، نتیجه و وضعیت مرحله در Journal ثبت می‌شود.
6. اگر برنامه بین اجرای do و ثبت `step_done` متوقف شود، recovery ابتدا وضعیت منبع اصلی را با `operation_id` بررسی می‌کند؛ سپس do یا undo را به‌صورت idempotent ادامه می‌دهد.
7. هر مرحله باید `operation_id` ثابت داشته باشد و اجرای مجدد آن اثر تکراری ایجاد نکند.
8. undo باید idempotent باشد و تنها اثر همان مرحله را جبران کند؛ undo نباید وضعیت جدیدتر و معتبر را بازنویسی کند.

## ۵.۴ Canonical Idempotency

کلید idempotency نباید صرفاً از `JSON.stringify(payload)` خام ساخته شود؛ ترتیب propertyها، مقادیر مبهم و فیلدهای زمان‌متغیر ممکن است کلید متفاوت تولید کنند.

- ورودی ابتدا با schema مشخص normalize می‌شود.
- کلید از `tenant_id + command_name + client_command_id` یا digest یک canonical JSON نسخه‌دار ساخته می‌شود.
- شناسه فرمان از سمت کلاینت باید برای retry همان فرمان ثابت بماند.
- اگر همان کلید با payload متفاوت برسد، خطای `SAGA_002` یا `IDEMPOTENCY_PAYLOAD_MISMATCH` صادر می‌شود؛ نتیجه قبلی کورکورانه برگردانده نمی‌شود.
- claim کلید idempotency باید با قید unique و عملیات اتمیک در Storage انجام شود تا دو tab هم‌زمان هر دو مالک اجرا نشوند.

## ۵.۵ Sagaهای الزامی

- `INVOICE_CREATE`: validate permission → ثبت invoice و outbox → ثبت stock movementها در صورت موجودی‌محور بودن → ثبت ledger entry → projection update.
- `INVOICE_CANCEL`: ثبت سند ابطال/معکوس‌کننده → stock reversal در صورت نیاز → ledger reversal → projection update.
- `PAYMENT_RECEIVE`: ثبت payment → ثبت cash/bank movement → ledger entry → projection update.
- `RETURN_CREATE`: ثبت return → stock movement ورودی در صورت قابل‌فروش بودن کالا → ledger credit/debit طبق سیاست → projection update.
- `PURCHASE_CREATE`: ثبت purchase → stock movement → supplier ledger → هزینه/مالیات مربوط → projection update.
- `EXPENSE_CREATE`: ثبت expense → cash/bank movement در صورت پرداخت‌شده بودن → projection update.
- `STOCK_TRANSFER`: ثبت انتقال خروج و ورود با شناسه انتقال مشترک و commitهای محلی کنترل‌شده.
- `IMPORT_BATCH`: اعتبارسنجی، preview، ثبت هر batch با شناسه یکتا، گزارش ردیف‌های موفق/ناموفق و امکان resume.

Summary مرحله‌ای مستقل و قابل بازیابی است؛ در صورت شکست Summary، منبع اصلی مالی نباید rollback شود. Summary از Outbox دوباره ساخته/به‌روز می‌شود.

---

# بخش ۶ — Summary Core

Summary داده مشتق‌شده و قابل بازسازی است؛ هرگز منبع حقیقت مالی نیست.

## ۶.۱ مالکیت

`core/summary_core` موتور عمومی است. ماژول دامنه schema، کلید، reducer و رویدادهای ورودی Summary خودش را ثبت می‌کند. نوشتن مستقیم Summary از UI یا ماژول خارج از API Summary ممنوع است.

## ۶.۲ جدول‌های مرجع

| جدول | کلید منطقی | رویدادهای تغذیه | محتوا | ثبت‌کننده |
|---|---|---|---|---|
| `customers_summary` | tenant + branch scope + customer_id | invoice، payment، return | مانده، خرید/برگشت/پرداخت، آخرین فعالیت | data/customers و customer_ledger |
| `suppliers_summary` | tenant + branch + supplier_id | purchase، payment.made | مانده و آخرین خرید | data/suppliers |
| `inventory_summary` | tenant + branch + item_id | stock movement، stocktake، transfer | موجودی و گردش | inventory |
| `sales_summary` | tenant + branch + date | invoice created/reversed | فروش روزانه/هفتگی/ماهانه | reports |
| `payments_summary` | tenant + branch + date + account_id | payment events | دریافتی/پرداختی | pos |
| `expenses_summary` | tenant + branch + date + category | expense.recorded | هزینه‌ها | finance |
| `dashboard_summary` | tenant + branch + period | رویدادهای Summary | شاخص‌های داشبورد | reports |
| `reports_cache` | report_key + normalized_filters_hash | summary.updated | cache گزارش | reports |
| `tax_summary` | tenant + branch + year + period + type | invoice/purchase | مالیات دوره‌ای | finance |

## ۶.۳ Exactly-once effect و Rebuild

- هر event پیش از اعمال delta در `summary_processed_events` با کلید projection-scoped بررسی می‌شود؛ `processed_events` برای Inbox/consumer dedupe عمومی است.
- ثبت `processed_event_id` و تغییر Summary باید در یک تراکنش محلی اتمیک انجام شود.
- اگر event قبلاً پردازش شده باشد، delta دوباره اعمال نمی‌شود.
- mutex صرفاً در حافظه کافی نیست؛ هماهنگی چند tab با claim/unique key در Storage و در صورت پشتیبانی `BroadcastChannel` انجام می‌شود.
- در Sync چنددستگاهی، dedupe باید سمت سرور نیز انجام شود.
- `summary_builder.rebuildAll()` Summary را از ledger و اسناد منبع بازسازی می‌کند؛ نه از Summary قبلی.
- `processed_events` مربوط به Inbox و `summary_processed_events` دو چرخه عمر جدا دارند. retention آن‌ها تابع checkpoint و افق replay است و طبق بخش ۳۷.۸ انجام می‌شود؛ حذف زمان‌محور ثابت بدون اثبات غیرقابل‌بازپخش بودن رویداد ممنوع است.
- پس از migration یا تشخیص ناسازگاری، Summary به‌صورت کنترل‌شده rebuild می‌شود.
- خطای Summary باعث از دست رفتن سند مالی نمی‌شود؛ Outbox pending باقی می‌ماند.

---

# بخش ۷ — لایه دقت محاسبات

## ۷.۱ اصول

- محاسبات پولی فقط در `core/calculation/calculator.js` انجام می‌شود.
- مقدار ذخیره‌شده پول، integer در واحد خرد تعریف‌شده برای همان ارز است؛ اعشار شناور JavaScript منبع محاسبه پول نیست.
- `Big.js` برای عملیات اعشاری دقیق و تبدیل‌های میانی استفاده می‌شود.
- `Number`, `parseFloat` و `Math.round` برای محاسبه یا تبدیل مبلغ پولی ممنوع‌اند.
- گرد کردن باید صریح، نسخه‌دار و بر اساس سیاست ارز/سند باشد.
- در روش گرد کردن سطری، ابتدا مبلغ هر سطر با سیاست مشخص گرد می‌شود و سپس جمع سطرهای گرد‌شده محاسبه می‌شود. این سیاست باید در همه ماژول‌های مالی یکسان باشد.

## ۷.۲ قرارداد API

```js
money.add(aMinor, bMinor, currencyCode);
money.subtract(aMinor, bMinor, currencyCode);
money.multiply(amountMinor, quantity, currencyCode, roundingMode);
money.divide(amountMinor, divisor, currencyCode, roundingMode);
money.calculateTax(amountMinor, rate, currencyCode, roundingMode);
money.sum(valuesMinor, currencyCode);
money.parseMajor(input, currencyCode, inputUnit);
money.formatMinor(amountMinor, currencyCode, locale, displayUnit);
```

- ورودی/خروجی ذخیره‌سازی به شکل integer string یا integer امن اعتبارسنجی‌شده است؛ برای جلوگیری از محدودیت `Number.MAX_SAFE_INTEGER`، مقدار بزرگ می‌تواند به‌صورت رشته عدد صحیح نگهداری شود.
- `inputUnit` اجباری است و فقط یکی از واحدهای مجاز ثبت‌شده در metadata ارز، مانند `IRR` یا `IRT`، می‌تواند باشد؛ مقدار پیش‌فرض ندارد. حذف این آرگومان باید در TypeScript/JSDoc و تست قرارداد به‌عنوان خطا شناخته شود.
- `Big` باید از رشته ساخته شود، نه از عدد اعشاری binary.
- خروجی هر تابع برای ذخیره‌سازی باید canonical باشد.
- تقسیم بر صفر `CALC_001` و ورودی نامعتبر `CALC_002` می‌دهد.
- overflow یا خروج از محدوده پشتیبانی‌شده باید با خطای مشخص رد شود؛ truncate خاموش ممنوع است.

## ۷.۳ نمونه پیاده‌سازی مرجع (شبه‌کد)

```js
import Big from 'big.js';

const ROUNDING = {
  HALF_UP: Big.roundHalfUp,
  HALF_EVEN: Big.roundHalfEven,
  DOWN: Big.roundDown
};

export const money = {
  add(a, b) {
    return new Big(String(a)).plus(String(b)).toFixed(0);
  },
  subtract(a, b) {
    return new Big(String(a)).minus(String(b)).toFixed(0);
  },
  multiplyMajor(a, b, scale, mode = 'HALF_UP') {
    return new Big(String(a))
      .times(String(b))
      .round(scale, ROUNDING[mode])
      .toFixed(scale);
  }
};
```

این نمونه صرفاً قرارداد را نشان می‌دهد؛ پیاده‌سازی نهایی باید متادیتای ارز را دریافت کند و تبدیل minor/major را در یک نقطه متمرکز انجام دهد. تنظیمات global کتابخانه نباید به‌صورت پراکنده در ماژول‌ها تغییر کند.

## ۷.۴ تست دقت

- تست مرزی برای صفر، منفی، مبلغ بسیار بزرگ، تقسیم اعشاری، مالیات، تخفیف و گرد کردن.
- حداقل ۱۰۰۰ تست property-based با seed ثابت و قابل بازتولید.
- مقایسه با oracle مستقل یا محاسبه مرجع decimal.
- تغییر seed در اجرای شبانه CI مجاز است، اما seed شکست باید ذخیره و قابل replay باشد.
- اختلاف حتی یک واحد خرد در تست مالی باید Build را fail کند.

---

# بخش ۸ — i18n

## ۸.۱ API

```js
i18n.t('invoice.created', { number: invoiceNumber });
i18n.setLang('fa');
i18n.getLang();
await i18n.load('fa');
i18n.list();
i18n.dir();
```

## ۸.۲ قواعد

- زبان‌های اولیه: `en`, `fa`, `ar`, `zh`, `tr`, `fr`, `ru`, `es`, `de`, `hi`.
- فایل ترجمه: `assets/i18n/<lang>.json`.
- در نصب جدید، پیشنهاد زبان از اولین زبان پشتیبانی‌شده در فهرست ترجیح مرورگر ساخته می‌شود؛ اگر هیچ زبان پشتیبانی‌شده‌ای نبود، پیشنهاد قطعی `en` است. این قاعده با Onboarding یکسان است.
- پیشنهاد زبان به معنی انتخاب و ذخیره خودکار نیست؛ کاربر در Onboarding آن را تأیید یا تغییر می‌دهد. پس از ذخیره انتخاب کاربر، تشخیص مرورگر هرگز بدون اجازه او زبان را تغییر نمی‌دهد.
- `i18n` مستقیماً Storage را تغییر نمی‌دهد. تغییر زبان از طریق event/setting service به ماژول Settings اعلام می‌شود.
- `dir` مقدار `ltr` یا `rtl` برمی‌گرداند و روی سند اعمال می‌شود.
- CSS باید از logical properties مانند `margin-inline-start` استفاده کند.
- قالب تاریخ، زمان، ارقام و واحد پول باید با locale و تنظیمات کسب‌وکار سازگار باشد.
- کلیدها و placeholderهای فایل زبان‌ها باید با زبان مرجع تطبیق داده شوند.
- متن خطاها نیز کلید ترجمه دارند؛ stack trace برای کاربر نمایش داده نمی‌شود.
- `npm run lint:i18n` در CI اجباری است.

---

# بخش ۹ — امنیت

## ۹.۱ جدول کنترل‌ها

| موضوع | سیاست |
|---|---|
| رمز ورود | ذخیره فقط password hash با salt یکتا؛ رمز خام هرگز ذخیره نمی‌شود |
| رمزنگاری داده | AES-GCM از طریق WebCrypto با nonce تصادفی و عدم استفاده مجدد nonce برای یک کلید |
| کلید داده | کلید تصادفی مستقل؛ با کلید مشتق‌شده از رمز و کلید بازیابی wrap می‌شود |
| مشتق‌سازی رمز | Argon2id از پیاده‌سازی معتبر و ممیزی‌شده؛ در صورت عدم امکان، PBKDF2 با پارامترهای مستند و قابل ارتقا |
| Session | توکن کوتاه‌عمر، ابطال‌پذیر و محدود به tenant/device |
| XSS | escape در خروجی، sanitizer برای HTML مجاز و منع HTML ناامن |
| CSRF | در صورت استفاده از cookie و backend، token و SameSite مناسب؛ در حالت صرفاً محلی کنترل سطح حمله |
| Rate limit | محدودیت تلاش ورود و عملیات حساس، با backoff |
| Authorization | بررسی مجوز در مرز سرویس و عملیات؛ UI به‌تنهایی مرز امنیت نیست |
| Secrets | هیچ رمز، کلید یا token در source code، log یا backup غیررمزنگاری‌شده قرار نمی‌گیرد |
| Plugin | محدودیت capability و دسترسی؛ Plugin قابل اعتماد فرض نمی‌شود |

## ۹.۲ طرح کلید و بازیابی

مشتق کردن مستقیم کلید اصلی داده از رمز کاربر باعث می‌شود تغییر یا فراموشی رمز، بازیابی داده را دشوار کند. بنابراین:

1. هنگام ایجاد tenant، یک Data Encryption Key تصادفی با قدرت رمزنگاری مناسب تولید می‌شود.
2. داده حساس با DEK رمز می‌شود.
3. DEK با کلید مشتق‌شده از رمز کاربر (KEK-password) wrap می‌شود.
4. در صورت فعال بودن، DEK جداگانه با Recovery Key تصادفی wrap می‌شود.
5. Recovery Key باید خارج از دستگاه و به‌صورت امن در اختیار مالک قرار گیرد؛ نمایش مجدد آن فقط طبق فرایند احراز هویت امن انجام می‌شود.
6. تغییر رمز، DEK را دوباره رمز نمی‌کند؛ فقط wrapper مربوط به رمز به‌روزرسانی می‌شود.
7. چرخش DEK و الگوریتم رمزنگاری باید نسخه‌دار و قابل بازیابی باشد.
8. اگر کاربر هم رمز و هم Recovery Key را از دست بدهد، داده رمزنگاری‌شده قابل بازیابی تضمین‌شده نیست. این محدودیت باید هنگام Onboarding شفاف اعلام شود.

WebCrypto API به‌صورت بومی Argon2 ارائه نمی‌کند. اگر Argon2id استفاده شود، باید از پیاده‌سازی معتبر و به‌روز WASM/کتابخانه‌ای استفاده شود و منبع، نسخه و تنظیمات آن ثبت شود. استفاده از عبارت مبهم «bcrypt-like» کافی نیست.

## ۹.۳ مدل تهدید و قواعد تکمیلی

- tenant و branch از ورودی دلخواه UI پذیرفته نمی‌شوند؛ از context احراز هویت‌شده استخراج و در هر query/write اعتبارسنجی می‌شوند.
- داده‌های رمزنگاری‌شده باید همراه `key_version`، `algorithm`، `nonce` و metadata لازم ذخیره شوند.
- nonce در AES-GCM برای هر کلید نباید تکرار شود.
- کلید رمزنگاری در Logger، crash report یا analytics ثبت نمی‌شود.
- CSP محدودکننده، عدم استفاده از inline script و dependency audit الزامی است.
- در صورت آفلاین بودن کامل، محدودیت امنیت دستگاه (دسترسی فیزیکی، پروفایل مرورگر و پاک شدن داده) باید مستند شود.
- رمزنگاری سمت کلاینت جایگزین کنترل دسترسی backend در نسخه Sync ابری نیست.

---

# بخش ۱۰ — ذخیره‌سازی و Multi-tenant

## ۱۰.۱ مدل پایگاه داده

- IndexedDB adapter پیش‌فرض نسخه وب است.
- یک database منطقی برای برنامه استفاده می‌شود؛ object storeها بر اساس دامنه و قرارداد schema تعریف می‌شوند.
- tenant و branch باید به‌صورت فیلدهای صریح و indexهای مرکب نگهداری شوند؛ prefix رشته‌ای مبهم تنها معیار جداسازی داده نیست.
- کلید منطقی یکتا حداقل شامل `tenant_id` و شناسه رکورد است؛ برای رکوردهای branch-scoped، `branch_id` نیز بخشی از کلید/index خواهد بود.
- `key_codec.js` مسئول ساخت و parse کلیدهای مرکب است؛ concatenation دستی در ماژول‌ها ممنوع.
- هر query و write باید tenant context را اجباری دریافت کند. query بدون tenant باید fail-closed شود.
- برای داده‌های global tenant مانند فهرست ارزهای عمومی، store جدا و قرارداد دسترسی read-only تعریف می‌شود.

## ۱۰.۲ Object Storeها و کلیدهای دامنه

کلیدهای دامنه مرجع:

`meta`, `settings`, `theme`, `language`, `users`, `roles`, `permissions`, `tenants`, `branches`, `customers`, `products`, `raw_materials`, `units`, `suppliers`, `currencies`, `customer_prices`, `whiteboard`, `invoices`, `invoice_lines`, `payments`, `cheques`, `returns`, `purchases`, `calendar_events`, `stage_recorder`, `expenses`, `invoice_costs`, `cost_defaults`, `tax_records`, `discount_rules`, `inventory_items`, `stock_movements`, `production_formula`, `stock_transfers`, `stocktakes`, `services`, `bundles`, `bank_accounts`, `cash_registers`, `pos_transactions`, `ledger_entries`, `rules`, `custom_rules`, `audit_log`, `archive_checkpoints`, `outbox`, `inbox`, `saga_journal`, `saga_locks`, `processed_events`, `summary_processed_events`, `summary_*`, `alerts`, `reminders`, `notifications`, `attachments`, `reports_cache`, `migration_journal`, `restore_journal`, `device_registry`, `base_currency`, `backup_metadata`.

هر store باید در `core/storage/schema.js` تعریف شود. نام‌های `inventory` و `cash_register` در نسخه قبلی بیش از حد کلی بودند؛ نام‌های تفکیک‌شده بالا از ابهام جلوگیری می‌کنند. Migration باید داده‌های قدیمی را بدون حذف محتوا به نام جدید منتقل کند. Storeهای tenant-scoped و قابل restore باید `generation_id` را در کلید یا indexهای لازم داشته باشند؛ `meta` شامل `active_generation_id` و نسخه‌های مرجع است و دسترسی به generation فقط از Storage Adapter مجاز است.

## ۱۰.۳ Indexهای الزامی

- invoices: `[tenant_id, branch_id, customer_id]`, `[tenant_id, branch_id, business_date]`, `[tenant_id, branch_id, status]`.
- payments: `[tenant_id, branch_id, customer_id]`, `[tenant_id, branch_id, occurred_at]`.
- stock_movements: `[tenant_id, branch_id, item_id, occurred_at]`.
- ledger_entries: `[tenant_id, branch_id, account_id, occurred_at]` و `[tenant_id, source_document_id]`.
- outbox: `[tenant_id, status, created_at]` و unique `event_id`.
- inbox/processed_events: unique `[tenant_id, event_id]`; `summary_processed_events`: unique `[tenant_id, projection_name, projection_version, generation_id, event_id]`.
- `saga_locks`: unique `[tenant_id, aggregate_type, aggregate_id]` و fencing token افزایشی.
- `archive_checkpoints`: unique `[tenant_id, archive_id]` و `[tenant_id, last_sequence]`.
- `meta`: کلید ثابت برای `active_generation_id`, `app_schema_version` و وضعیت restore؛ update pointer فقط در transaction کوتاه مجاز است.
- saga_journal: unique `[tenant_id, idempotency_key]` و `[tenant_id, status, updated_at]`.

## ۱۰.۴ Query و صفحه‌بندی

- گزارش‌های حجیم cursor-based هستند؛ offset pagination برای داده متغیر توصیه نمی‌شود.
- UI فهرست‌های بزرگ از virtual scrolling استفاده می‌کند.
- مرتب‌سازی باید index-backed باشد یا هزینه آن مشخص شود.
- query باید فیلتر tenant و branch را در adapter اعمال کند، نه اینکه صرفاً بعد از دریافت داده در UI فیلتر شود.

---

# بخش ۱۱ — Schema Migration

## ۱۱.۱ قرارداد Migration

هر migration دارای `id`، `from_version`، `to_version`، `checksum`، `up()`، پیش‌شرط‌ها و در صورت امکان `down()` است. Migration باید idempotent و قابل resume باشد.

## ۱۱.۲ اجرای امن

1. پیش از migration، نسخه schema و وضعیت برنامه بررسی می‌شود.
2. در صورت نیاز، backup/snapshot سازگار ایجاد می‌شود.
3. رکورد migration در `migration_journal` با وضعیت `started` و checkpoint ثبت می‌شود.
4. migration در batchهای کوتاه و تراکنش‌های IndexedDB کوتاه اجرا می‌شود.
5. پس از هر batch، checkpoint پایدار ثبت می‌شود.
6. پس از اتمام، invariantهای داده بررسی و وضعیت `completed` ثبت می‌شود.
7. Summaryهای متأثر پس از migration rebuild یا versioned-recalculate می‌شوند.

## ۱۱.۳ Rollback و Forward Fix

- اجرای خودکار `down()` پس از هر خطای `up()` ممنوع است؛ rollback ممکن است ناقص یا مخرب باشد.
- سیاست پیش‌فرض برای migration شکست‌خورده، توقف امن و گزارش است.
- `down()` فقط وقتی اجرا می‌شود که برای همان migration تست‌شده، برگشت‌پذیر و بدون از دست دادن داده باشد.
- در migrationهای داده‌ای بزرگ، forward-fix و checkpoint ترجیح دارد.
- Migration نباید در یک تراکنش طولانی IndexedDB اجرا شود.
- checksum migration اجراشده نباید تغییر کند؛ تغییر منطق migration منتشرشده نیازمند migration جدید است.

---

# بخش ۱۲ — پشتیبان‌گیری و بازیابی

## ۱۲.۱ فرمت Backup

- بسته backup شامل manifest، schema_version، tenant_id، زمان تهیه، نسخه برنامه، فهرست storeها، شمار رکوردها، الگوریتم/نسخه رمزنگاری و hash هر بخش است.
- داده‌ها می‌توانند در JSON/ZIP بسته‌بندی شوند؛ برای داده حساس، رمزنگاری AES-GCM الزامی است.
- backup باید از داده‌های سازگار و snapshot منطقی گرفته شود؛ export ساده هم‌زمان از storeهای در حال تغییر بدون consistency marker ممنوع.
- backup شامل DEK خام یا password خام نیست. wrapperهای کلید فقط طبق طرح امنیتی بخش ۹ صادر می‌شوند.

## ۱۲.۲ Restore

1. فایل و manifest اعتبارسنجی می‌شود.
2. امضا/hash و تمامیت بخش‌ها بررسی می‌شود.
3. مالکیت tenant و مقصد بازیابی تأیید می‌شود.
4. کلید لازم با رمز یا Recovery Key باز می‌شود.
5. نسخه schema بررسی و migrationهای لازم برنامه‌ریزی می‌شوند.
6. داده ابتدا در فضای staging یا پایگاه موقت وارد می‌شود.
7. invariantهای مالی، شمار رکوردها، روابط و کلیدهای یکتا بررسی می‌شوند.
8. داده در همان database و در یک `generation_id` غیرفعال staging می‌شود؛ پس از verify، تغییر `active_generation_id` در یک تراکنش کوتاه IndexedDB انجام می‌شود. تعویض/rename اتمیک database در IndexedDB وجود ندارد؛ جزئیات و recovery در بخش ۳۷.۵ است.
9. Summaryها از منبع اصلی rebuild می‌شوند.
10. گزارش نتیجه و hash نهایی ثبت می‌شود.

## ۱۲.۳ سیاست اجرا

- backup محلی از فاز ۲ فعال می‌شود.
- backup ابری در فاز ۱۳ و فقط با رضایت/تنظیمات روشن کاربر فعال می‌شود.
- backup موفق باید قابل آزمون restore باشد؛ صرف وجود فایل کافی نیست.
- قبل از تغییرات ساختاری مهم، backup اجباری است.
- در محیط مرورگر، IndexedDB ممکن است با پاک‌سازی داده مرورگر یا فشار فضای ذخیره‌سازی حذف شود؛ PWA تضمین دائمی بودن داده نمی‌دهد. یادآوری backup و نمایش وضعیت فضای ذخیره‌سازی ضروری است.

---

# بخش ۱۳ — Sync Protocol

## ۱۳.۱ اصول

- Sync انتقال تغییرات است، نه جایگزین ledger و قواعد دامنه.
- هر دستگاه `device_id` پایدار و هر فرمان `command_id` یکتا دارد.
- Outbox محلی تغییرات را با ترتیب منطقی و شناسه پایدار نگه می‌دارد.
- سمت دریافت‌کننده Inbox و idempotency دارد.
- هر رکورد همگام‌شونده دارای `tenant_id`, `branch_id` در صورت نیاز، `entity_version`, `updated_at`, `updated_by`, `device_id`, `sync_status` است.

## ۱۳.۲ حل تعارض

- LWW فقط برای تنظیمات غیرمالی و داده‌های ساده‌ای که overwrite آن‌ها پذیرفته شده، قابل استفاده است.
- LWW برای invoice، payment، return، purchase، stock movement، ledger و اسناد مالی ممنوع است.
- اسناد مالی append-only یا correction/reversal-based هستند؛ ویرایش هم‌زمان با ثبت سند اصلاحی حل می‌شود.
- تعارض مالی به `sync.conflict` منجر می‌شود و نیازمند reconciliation است؛ هیچ پرداخت یا سند مالی نباید بی‌صدا حذف/جایگزین شود.
- ترتیب زمان دستگاه به‌تنهایی مرجع قطعی نیست؛ ساعت دستگاه ممکن است نادرست باشد. شناسه، نسخه aggregate و ترتیب ثبت سمت سرور باید لحاظ شوند.
- سیاست ادغام هر نوع entity در `docs/SYNC_PROTOCOL.md` مشخص می‌شود.

## ۱۳.۳ انتقال امن

- ارتباط با backend فقط روی TLS.
- هر درخواست tenant و مجوز را سمت سرور دوباره اعتبارسنجی می‌کند.
- رویدادهای تکراری dedupe می‌شوند.
- retry با backoff و jitter انجام می‌شود.
- داده محلی تا تأیید durable سرور حذف نمی‌شود.
- Sync ناقص قابل resume است و checkpoint دارد.

---

# بخش ۱۴ — Import / Export

## ۱۴.۱ فرمت‌ها

CSV، JSON و Excel (xlsx). قالب‌های legacy مانند هلو، محک و سپیدار در `modules/extra/legacy_import/` نگهداری می‌شوند.

## ۱۴.۲ فرایند Import

1. شناسایی فرمت و نسخه فایل.
2. اسکن فایل و محدودیت حجم/نوع.
3. نگاشت ستون‌ها و preview.
4. اعتبارسنجی ساختاری و دامنه‌ای.
5. تشخیص duplicate بر اساس کلید تجاری و fingerprint.
6. انتخاب سیاست تعارض: `skip`, `update` یا `duplicate`؛ برای اسناد مالی `update` مستقیم مجاز نیست و باید correction بسازد.
7. ثبت batchهای تراکنشی با `import_id` ثابت.
8. گزارش نتیجه به تفکیک ردیف و خطا.
9. ثبت audit و امکان resume یا گزارش rollback/compensation.

## ۱۴.۳ Export

- Export بر اساس مجوز `export` و scope tenant/branch انجام می‌شود.
- داده حساس فقط با مجوز و در صورت نیاز با رمزنگاری صادر می‌شود.
- فایل خروجی شامل زمان، نسخه schema و محدوده داده است.
- CSV باید در برابر spreadsheet formula injection ایمن شود.
- Export نباید به‌عنوان backup کامل معرفی شود مگر همه object storeها و metadataهای لازم را پوشش دهد.

---

# بخش ۱۵ — Observability

## ۱۵.۱ Audit Log

- append-only است؛ update و delete عادی ممنوع.
- هر رکورد شامل `audit_id`, `tenant_id`, `branch_id`, `who`, `when`, `entity`, `entity_id`, `action`, `before_hash`, `after_hash`, `correlation_id`, `device_id` و metadata غیرحساس است.
- نگهداری snapshot کامل `before/after` فقط در صورت ضرورت و با رمزنگاری/محدودیت دسترسی انجام می‌شود؛ رمز، token و کلید هرگز وارد audit نمی‌شود.
- hash chain باید checkpoint قابل بررسی داشته باشد؛ آرشیو باید پیوستگی زنجیره را حفظ کند. ساختار checkpoint آرشیو در بخش ۳۷.۷ الزامی است.
- ساعت دستگاه به‌تنهایی برای ترتیب امنیتی کافی نیست؛ sequence یا server receipt در نسخه Sync ثبت می‌شود.
- هر archive باید یک رکورد `archive_checkpoint` داشته باشد که حداقل `tenant_id`, `archive_id`, `first_sequence`, `last_sequence`, `first_event_hash`, `last_event_hash`, `previous_checkpoint_hash`, `archive_manifest_hash`, `created_at` و `signature` را نگه دارد. اولین رکورد آرشیو بعدی باید به `last_event_hash` و hash checkpoint قبلی متصل شود. اعتبارسنجی باید بتواند از checkpoint genesis تا آخرین checkpoint و سپس رکوردهای فعال را بررسی کند.

## ۱۵.۲ Logger و Error Handler

- Logger برای تشخیص عملیاتی است؛ Audit Log برای ثبت تغییرات حساس و قابل پیگیری.
- این دو جایگزین یکدیگر نیستند.
- خطاها با code، severity، correlation_id و context پاک‌سازی‌شده ثبت می‌شوند.
- stack trace فقط در محیط توسعه و بدون داده حساس نمایش داده می‌شود.
- خطای Logger نباید عملیات مالی اصلی را بی‌صدا تغییر دهد؛ سیاست fallback به console محدود و کنترل‌شده است.

## ۱۵.۳ Health و Diagnostics

شاخص‌های لازم: تعداد Outbox pending، تعداد Sagaهای نیازمند بررسی، آخرین backup موفق، آخرین restore test، وضعیت Sync، quota/storage usage، نسخه schema و خطاهای migration. نمایش این شاخص‌ها باید از داده واقعی باشد و مقدار ساختگی یا پیش‌فرض به‌عنوان سلامت نمایش داده نشود.

---

# بخش ۱۶ — Plugins (تنها مکانیزم Extension)

## ۱۶.۱ ساختار

هر Plugin در `plugins/<name>/` شامل `manifest.json` و `index.js` است. `plugins/registry.js` metadata، وضعیت و نسخه‌ها را مدیریت می‌کند؛ `plugins/loader.js` اعتبارسنجی و بارگذاری را انجام می‌دهد. این دو با `core/registry` یکی نیستند:

- `core/registry`: ثبت سرویس‌ها و ماژول‌های داخلی برنامه.
- `plugins/registry`: ثبت metadata و lifecycle افزونه‌ها.
- `plugins/loader`: اعتبارسنجی manifest، بررسی dependency و اجرای lifecycle.

## ۱۶.۲ Manifest و API

```json
{
  "name": "example_plugin",
  "version": "1.0.0",
  "apiVersion": "1",
  "dependencies": [],
  "tenantScoped": true,
  "capabilities": ["reports.read"],
  "entry": "index.js"
}
```

```js
export default {
  name: 'example_plugin',
  version: '1.0.0',
  dependencies: [],
  tenantScoped: true,
  capabilities: ['reports.read'],
  register(context) {},
  unregister(context) {}
};
```

## ۱۶.۳ قواعد امنیت و چرخه عمر

- Plugin پیش از فعال‌سازی از نظر schema، نسخه API، dependency و capability بررسی می‌شود.
- دسترسی Plugin حداقلی و capability-based است.
- Plugin tenant-scoped فقط در tenant مجاز فعال می‌شود و داده tenant دیگر را نمی‌بیند.
- Plugin نمی‌تواند calculator، coordinator، permission policy یا tenant resolver را جایگزین کند.
- Plugin نمی‌تواند مستقیماً object storeهای مالی را تغییر دهد؛ عملیات باید از APIهای مجاز و Saga عبور کند.
- `unregister` باید listenerها، timerها و منابع را آزاد کند.
- خطای Plugin نباید bootstrap یا عملیات حیاتی Core را از کار بیندازد.
- نصب/به‌روزرسانی Plugin باید نسخه‌دار، قابل rollback و در audit ثبت شود.

---

# بخش ۱۷ — نقشه راه ۱۶ فازی

ترتیب زیر حفظ ساختار ۱۶ فازی نسخه 4.3.0 را دنبال می‌کند؛ وضعیت «انجام‌شده» فقط پس از وجود کد، تست و پذیرش ثبت می‌شود.

| فاز | عنوان | محتوا | معیار خروج |
|---|---|---|---|
| ۱ | Core پایه | container، event_bus پایه، storage interface، registry، logger، error_handler، tenant_interface، theme interface، i18n، manifest و sw skeleton | bootstrap اجرا شود؛ lint/build و تست قرارداد پایه پاس شود؛ `sw.js` فقط placeholder باشد و هیچ‌جا register نشود |
| ۲ | Core تکمیلی | calculator، coordinator، saga_journal، saga_lock، summary_core، builder/setup، security، migration، audit_log، auto_backup، cache، validator، adapters و outbox/inbox | تست دقت، crash recovery، idempotency، backup/restore و tenant isolation پاس شود |
| ۳ | داده‌های پایه | customers، products، raw_materials، units، currencies، suppliers، customer_prices، whiteboard و identity کامل | CRUD مجاز، migration، permission و Summary اولیه کار کند |
| ۴ | عملیات | invoices، payments، cheques، returns، purchases، calendar_events، stage_recorder | جریان‌های مالی از Saga و ledger عبور کنند؛ تست integration کامل |
| ۵ | محاسبات | customer_ledger و fingerprint | مانده از ledger قابل بازسازی و با اسناد منبع reconcile شود |
| ۶ | مالی | expenses، invoice_costs، cost_defaults، tax، discount و tax_summary | تست مالیات/تخفیف/هزینه و دقت پولی پاس شود |
| ۷ | انبار | inventory، production_formula، barcode، stock_transfer، stocktake و inventory_summary | موجودی فقط از stock movement قابل محاسبه باشد |
| ۸ | صندوق | pos، cash_register، bank_accounts | جریان دریافت/پرداخت با سند مالی و ledger هماهنگ باشد |
| ۹ | گزارش‌ها | reporter، advanced reports، dashboard، visualization، print_pdf و Summaryهای گزارش | گزارش‌ها با منبع اصلی reconcile شوند |
| ۱۰ | تکمیلی | extra/io، notification، ui_helpers، ops، legacy_import و multi_branch | قابلیت‌های تکمیلی تست و مجوزدهی شوند |
| ۱۱ | قواعد | rules و custom_rules | اجرای Rule قابل ردیابی، محدود و تست‌پذیر باشد |
| ۱۲ | ارتباطات | sms، social_messaging، share_link، portal | رضایت، privacy، صف ارسال و ثبت نتیجه رعایت شود |
| ۱۳ | همگام‌سازی | sync، backup_cloud و مستند Sync | تعارض مالی بدون حذف خاموش حل شود؛ تست چنددستگاهی پاس شود |
| ۱۴ | افزونه‌ها | plugins، registry و loader | lifecycle، capability و isolation تست شود |
| ۱۵ | اختصاصی مشتری | Pluginهای tenantScoped | جداسازی tenant و محدودیت دسترسی تست شود |
| ۱۶ | UI و PWA | نهایی‌سازی UI، تم، انیمیشن، PWA، RTL/LTR و accessibility | نصب، offline، update و restore روی دستگاه واقعی تست شود |

### ۱۷.۱ قواعد ترتیب اجرا

- فاز بعدی زمانی آغاز می‌شود که معیار خروج فاز قبل پاس شده باشد.
- وضعیت فاز در Roadmap با شواهد تست ثبت می‌شود، نه صرفاً با ایجاد فایل‌ها.
- قابلیت‌های آینده می‌توانند در ساختار پوشه‌ها حضور داشته باشند اما feature flag یا API ناتمام نباید در UI به‌عنوان قابلیت آماده نمایش داده شود.
- Core پایه نباید پیش از تثبیت قراردادهای پول، tenant و Storage وارد عملیات مالی واقعی شود.

---

# بخش ۱۸ — تست

## ۱۸.۱ انواع تست

- Unit: calculator، rounding، tax، discount، validators، key codec، permission policy.
- Integration: invoice create/cancel، payment receive، return، purchase، expense، stock transfer.
- Contract: Event envelope، Storage adapter، Plugin API، Summary reducer.
- Migration: ارتقا از هر schema پشتیبانی‌شده و resume پس از crash.
- Recovery: قطع برنامه بین هر دو مرحله Saga، قبل/بعد commit و حین compensation.
- Concurrency: دو tab هم‌زمان، دو درخواست با idempotency یکسان، دو دستگاه آفلاین و conflict مالی.
- E2E: Playwright برای جریان‌های اصلی UI.
- Security: tenant isolation، permission bypass، XSS، session expiry، backup encryption.

## ۱۸.۲ تست‌های اجباری CI

- `tests/unit/calculator.test.js` با حداقل ۱۰۰۰ حالت property-based.
- `tests/unit/rounding.test.js`.
- `tests/unit/tax.test.js`.
- `tests/unit/key_codec.test.js`.
- `tests/unit/permissions.test.js`.
- `tests/integration/invoice-create.test.js`.
- `tests/integration/payment-receive.test.js`.
- `tests/integration/return-flow.test.js`.
- `tests/recovery/saga-crash-recovery.test.js`.
- `tests/concurrency/idempotency-race.test.js`.
- `tests/migration/migration-resume.test.js`.
- `npm run lint`, `npm run lint:i18n` و `npm run build`.

## ۱۸.۳ داده تست

- Seed تست باید deterministic باشد.
- تست تصادفی باید seed شکست را ذخیره کند.
- تست‌ها نباید به دیتابیس واقعی یا داده واقعی مشتری متصل شوند.
- زمان، شناسه و random generator در تست قابل تزریق باشند.
- هر باگ اصلاح‌شده باید تست regression داشته باشد.

---

# بخش ۱۹ — قوانین تحویل

- کد تحویلی باید کامل و قابل اجرا باشد؛ placeholder و تابع خالی به‌عنوان قابلیت کامل پذیرفته نیست.
- مسیر دقیق هر فایل اعلام شود.
- دستور نصب، اجرا و تست ذکر شود.
- توضیح هر تحویل کوتاه و روشن باشد؛ اما مستندات معماری از محدودیت دو خط مستثنا هستند.
- کامنت در کد باید انگلیسی و فنی باشد؛ متن فارسی نمایشی فقط در i18n قرار می‌گیرد.
- تغییرات باید همراه تست و به‌روزرسانی مستندات مربوط باشند.
- هیچ تغییر مالی بدون تست دقت و integration پذیرفته نیست.
- فایل‌های تولیدشده، dependencyهای جدید و مجوز آن‌ها باید در commit مشخص باشند.

---

# بخش ۲۰ — قوانین غیرقابل مذاکره

1. متن نمایشی ثابت در منطق برنامه ممنوع.
2. ترجمه‌ها در `assets/i18n/` نگهداری می‌شوند.
3. هیچ فیلتر زبان یا کاراکتر در Build مجاز نیست.
4. هیچ فیلتر مخرب UTF-8 مجاز نیست.
5. هیچ حذف غیر ASCII در Build مجاز نیست.
6. زبان ذخیره‌شده کاربر بدون اجازه تغییر نمی‌کند.
7. محاسبات پولی فقط از `calculator.js` عبور می‌کنند.
8. عملیات مالی فقط از `coordinator.js` و Sagaهای ثبت‌شده عبور می‌کنند.
9. Summary فقط از `summary_core` نوشته می‌شود.
10. import بین ماژول‌ها فقط از public API مجاز است.
11. Core از Modules و Plugins import نمی‌کند.
12. هر query و write دامنه‌ای tenant scope را اعتبارسنجی می‌کند.
13. اسناد مالی با LWW جایگزین یا حذف نمی‌شوند.
14. هر فرمان مالی idempotency پایدار دارد.
15. داده دامنه و Outbox مرتبط باید در یک commit محلی اتمیک ثبت شوند.
16. Summary قابل بازسازی است و منبع حقیقت مالی نیست.
17. هیچ خطای مالی یا Sync نباید به حذف خاموش داده منجر شود.
18. Backup فقط وقتی معتبر است که restore آن آزموده شده باشد.

---

# بخش ۲۱ — تفکیک‌ها و رفع تناقض‌ها

| موضوع | تفکیک قطعی | قانون نهایی |
|---|---|---|
| settings | `modules/identity/settings` مالک منطق تنظیمات؛ Storage فقط داده را نگه می‌دارد | settings module ≠ settings object store |
| theme | Core فقط interface/resolver؛ پیاده‌سازی در identity/settings | Core به Module import نمی‌کند |
| i18n | زیرساخت Core؛ ذخیره انتخاب زبان با Settings از طریق event/API | i18n مستقیم Storage را تغییر نمی‌دهد |
| audit_log | Core append/hash؛ ماژول‌ها محتوای رویداد audit را تولید می‌کنند | Audit append-only و مستقل از Logger |
| summary_core | موتور؛ جدول و reducer در ماژول دامنه ثبت می‌شود | Summary منبع حقیقت نیست |
| calculation | Core فقط محاسبات عمومی پول؛ ledger محاسبه دامنه‌ای در modules/calculation | محاسبات پولی پایه فقط calculator |
| PWA | فایل‌ها از فاز ۱؛ فعال‌سازی فاز ۱۶ | وجود فایل به معنی فعال بودن نیست |
| snapshot/backup | Snapshot محلی و backup کامل دو مفهوم مجزا هستند | restore باید manifest و schema را بررسی کند |
| Core dependency | وابستگی Core به قرارداد Core مجاز؛ چرخه ممنوع | «فقط خودش» به معنی عدم import هیچ Core دیگر نیست |
| Registry | core registry برای سرویس/ماژول؛ plugin registry برای افزونه | مسئولیت‌ها جدا هستند |
| tenant/branch | tenant مرز امنیتی؛ branch محدوده عملیاتی داخل tenant | هر دو در query و permission لحاظ می‌شوند |
| EventBus/Saga | Saga عملیات را orchestrate می‌کند؛ EventBus رویداد commit‌شده را dispatch می‌کند | handler رویداد نباید عملیات مالی اصلی را دوباره اجرا کند |
| Exactly-once | انتقال ممکن است at-least-once باشد | dedupe باید exactly-once effect ایجاد کند |
| Migration rollback | rollback خودکار همیشه امن نیست | checkpoint و forward-fix پیش‌فرض است |
| Sync | LWW فقط برای داده غیرمالی مجاز | سند مالی append/reversal-based است |
| Currency | ارز دارای exponent و display unit است | ریال و تومان را با ضرب ثابت ۱۰۰ فرض نکنید |

---

# بخش ۲۲ — Saga Failure Handling

## ۲۲.۱ شکست Undo

- در صورت شکست undo، وضعیت `compensation_failed` ثبت می‌شود.
- Saga به `manual_review` منتقل می‌شود؛ اجرای مجدد خودکار نامحدود ممنوع است.
- رویداد `transaction.failed` با envelope استاندارد و payload شامل saga، step، error code و وضعیت rollback منتشر می‌شود.
- اپراتور مجاز باید بتواند وضعیت را مشاهده و پس از بررسی، retry یا ثبت correction انجام دهد.
- هیچ عملیات دستی نباید Journal را پاک یا تاریخچه را بازنویسی کند.

## ۲۲.۲ Retry Policy

- retry فقط برای خطاهای transient مجاز است.
- تعداد retry پیش‌فرض حداکثر ۳ بار با backoff نمایی و jitter است؛ مقدار دقیق قابل تنظیم و ثبت می‌شود.
- retry یک مرحله باید همان `operation_id` را استفاده کند.
- خطای validation، permission، conflict یا constraint به‌صورت خودکار retry نمی‌شود.
- undo نیز حداکثر retry کنترل‌شده دارد؛ پس از آن manual review.

## ۲۲.۳ Idempotency

- کلید در محدوده tenant یکتا است.
- payload normalize و canonical می‌شود.
- تکرار همان کلید با همان payload نتیجه قبلی را بازمی‌گرداند.
- تکرار همان کلید با payload متفاوت خطاست.
- claim کلید در Storage اتمیک و دارای unique constraint است.

## ۲۲.۴ Crash Recovery

در startup:

1. برنامه Journalهای ناقص را می‌خواند.
2. برای هر Saga lock/claim می‌گیرد.
3. وضعیت منبع اصلی را با operation_id بررسی می‌کند.
4. اگر مرحله انجام نشده، طبق سیاست resume یا compensate می‌کند.
5. اگر مرحله انجام شده ولی ثبت `step_done` قطع شده، نتیجه را reconcile و Journal را تکمیل می‌کند.
6. Sagaهای `done` بدون اثر مجدد باقی می‌مانند.
7. Sagaهای `compensation_failed` و `manual_review` فقط گزارش می‌شوند و خودکار دستکاری نمی‌شوند.
8. پس از recovery، Outbox pending مجدداً dispatch می‌شود.

قانون «هر Saga pending را همیشه rollback کن» حذف می‌شود؛ تصمیم resume/compensate به نوع فرمان، وضعیت مرحله و امکان اثبات اثر بستگی دارد. تصمیم اجرایی برای Sagaهای تعریف‌شده باید از ماتریس بخش ۳۷.۲ پیروی کند؛ پیاده‌سازی حق ندارد بر اساس حدس یا صرفاً آخرین وضعیت Journal تصمیم بگیرد.

## ۲۲.۵ خطاهای transient و non-transient

Transient نمونه‌ها:
- `network_error`
- `timeout`
- `storage_busy`
- `lock_contention`
- `temporary_unavailable`

Non-transient نمونه‌ها:
- `validation_error`
- `permission_error`
- `not_found`
- `constraint_violation`
- `calculation_error`
- `idempotency_payload_mismatch`
- `tenant_scope_violation`

هر خطا باید بر اساس code و context طبقه‌بندی شود؛ تشخیص صرفاً از روی متن خطا ممنوع است.

---

# بخش ۲۳ — Retention Policies

## ۲۳.۱ Snapshot

- Snapshot محلی هر ۲۴ ساعت یا هر ۱۰۰۰ تغییر مهم (هرکدام زودتر) پیشنهاد می‌شود.
- حداکثر ۷ Snapshot سریع نگهداری می‌شود؛ حذف قدیمی‌ترین فقط پس از تأیید سلامت Snapshot جدید و رعایت سیاست retention انجام می‌شود.
- Snapshot شامل manifest، schema_version و hash است.
- Snapshot جایگزین backup مستقل و قابل انتقال نیست.

## ۲۳.۲ Audit Log

- Audit Log از نظر منطقی append-only و immutable است. رکورد فعال فقط پس از ساخت، verify و ثبت checkpoint آرشیو می‌تواند از store فعال compact شود؛ نسخه آرشیوی و checkpoint حذف یا overwrite نمی‌شوند.
- حداقل دوره نگهداری طبق سیاست کسب‌وکار و قوانین محل استفاده تعیین می‌شود؛ مقدار پیش‌فرض پروژه یک سال است، اما این عدد به معنی مجوز حذف پس از یک سال نیست.
- پس از دوره فعال، داده به آرشیو منتقل می‌شود؛ hash chain و checkpoint باید پیوسته بماند. حذف نسخه فعال فقط پس از verify مستقل آرشیو و ثبت checkpoint مجاز است؛ آرشیو immutable باقی می‌ماند.
- حذف قانونی/درخواست حریم خصوصی باید با سیاست حقوقی و ثبت tombstone/گزارش انجام شود؛ حذف خاموش مجاز نیست.

## ۲۳.۳ Logger

- سطح پیش‌فرض `info` و debug فقط در حالت توسعه یا با فعال‌سازی مجاز.
- Log عملیاتی محدود و قابل چرخش است؛ مقدار ۱۰۰۰ رکورد فقط پیش‌فرض cache محلی است، نه سیاست نگهداری audit.
- ارسال به backend در فاز ۱۳ و با حداقل‌سازی داده و رضایت/سیاست روشن انجام می‌شود.
- اطلاعات حساس و محتوای کامل سند مالی در log عمومی قرار نمی‌گیرد.

## ۲۳.۴ رویدادهای پردازش‌شده (Inbox و Summary)

- برای `inbox`، شناسه رویداد تا زمانی نگهداری می‌شود که producer مربوطه watermark/ack پایدار اعلام کند و هیچ مسیر replay مجاز نتواند رویدادی قدیمی‌تر از آن watermark ارسال کند.
- حذف inbox record صرفاً بر اساس «۳۰ روز گذشته» مجاز نیست. زمان به‌تنهایی اثبات نمی‌کند که رویداد دوباره دریافت نخواهد شد.
- برای Summary، dedupe به `tenant_id + projection_name + projection_version + generation_id + event_id` وابسته است. هنگام rebuild، projection جدید در generation جدا ساخته می‌شود؛ پس از verify و فعال‌سازی generation جدید، dedupe generation قدیمی می‌تواند پاک شود.
- `processed_events` نباید صرفاً به دلیل بزرگ شدن جدول حذف شود. compact کردن فقط با checkpoint معتبر و تضمین محدود شدن افق replay مجاز است.
- منبع حقیقت rebuild، ledger و اسناد دامنه است؛ Summary قبلی و processed markerهای projection قدیمی منبع حقیقت نیستند.

## ۲۳.۵ Cache

- TTL پیش‌فرض ۵ دقیقه.
- invalidation بر اساس نسخه Summary و کلیدهای وابستگی انجام می‌شود.
- سقف حافظه cache قابل تنظیم است؛ cache قابل حذف و بازسازی است.
- cache نباید برای مانده حساب یا موجودی قطعی به‌عنوان منبع حقیقت استفاده شود.

---

# بخش ۲۴ — Error Codes

فرمت: `AREA_NNN`. کدها ثابت و قابل جست‌وجو هستند؛ متن نمایشی از i18n دریافت می‌شود.

## ۲۴.۱ حوزه‌ها

- `CALC_xxx`: محاسبات.
- `SAGA_xxx`: Saga و Coordinator.
- `STORAGE_xxx`: ذخیره‌سازی.
- `AUTH_xxx`: احراز هویت و مجوز.
- `VALID_xxx`: اعتبارسنجی.
- `SYNC_xxx`: همگام‌سازی.
- `IMPORT_xxx`: ورود داده.
- `PLUGIN_xxx`: افزونه.
- `I18N_xxx`: ترجمه.
- `MIGRATION_xxx`: migration.
- `BACKUP_xxx`: backup/restore.
- `TENANT_xxx`: جداسازی tenant.
- `CORE_xxx`: خطای عمومی.

## ۲۴.۲ نمونه کدها

| کد | معنا |
|---|---|
| CALC_001 | تقسیم بر صفر |
| CALC_002 | ورودی پولی نامعتبر |
| CALC_003 | خروج از محدوده عددی |
| CALC_004 | واحد پول یا exponent ناشناخته |
| SAGA_001 | جبران مرحله شکست خورد |
| SAGA_002 | idempotency key با payload متفاوت |
| SAGA_003 | مرحله Saga ناشناخته |
| SAGA_004 | claim اجرای Saga ناموفق |
| STORAGE_001 | IndexedDB در دسترس نیست |
| STORAGE_002 | سهمیه ذخیره‌سازی پر شده |
| STORAGE_003 | کلید یا scope نامعتبر |
| STORAGE_004 | تراکنش محلی abort شد |
| AUTH_001 | session منقضی |
| AUTH_002 | دسترسی رد شد |
| AUTH_003 | رمز اشتباه |
| AUTH_004 | کلید بازیابی نامعتبر |
| VALID_001 | فیلد الزامی خالی |
| VALID_002 | نوع داده اشتباه |
| SYNC_001 | تعارض همگام‌سازی |
| SYNC_002 | event تکراری یا نامعتبر |
| IMPORT_001 | فرمت فایل نامعتبر |
| PLUGIN_001 | manifest نامعتبر |
| I18N_001 | کلید ترجمه یافت نشد |
| MIGRATION_001 | migration ناموفق |
| BACKUP_001 | hash یا manifest backup نامعتبر |
| TENANT_001 | tenant scope نامعتبر |
| CORE_001 | سرویس در Container ثبت نشده |

فهرست کامل در `core/error_handler/codes.js` نگهداری می‌شود. افزودن کد جدید باید در تست و ترجمه خطا منعکس شود.

---

# بخش ۲۵ — Container و Service Registration

## ۲۵.۱ قرارداد

- هر Core service و Module در مرحله bootstrap ثبت می‌شود.
- هر ماژول `register(container)` دارد و فقط سرویس‌های متعلق به خودش را ثبت می‌کند.
- Container از نام سرویس یکتا و metadata شامل scope و lifecycle پشتیبانی می‌کند.
- سرویس‌ها می‌توانند `singleton`، `transient` یا `scoped` باشند؛ scope برای tenant/session باید صریح باشد.
- factory نباید هنگام resolve عملیات مالی یا side effect غیرقابل بازگشت اجرا کند.

## ۲۵.۲ Dependency Graph

- `app.js` ترتیب ثبت را از dependency graph می‌سازد.
- چرخه dependency در bootstrap خطاست.
- وابستگی اعلام‌نشده یا resolve زودهنگام خطای `CORE_001` ایجاد می‌کند.
- lazy فقط برای سرویس‌هایی مجاز است که ساخت دیرهنگام آن‌ها اثر جانبی خطرناک ندارد.
- dispose/unregister برای آزادسازی منابع و listenerها الزامی است.

## ۲۵.۳ نمونه API

```js
container.register('logger', loggerFactory, { lifetime: 'singleton' });
container.register('customer_service', customerFactory, { lifetime: 'scoped' });
const logger = container.resolve('logger');
```

---

# بخش ۲۶ — PWA و Service Worker

## ۲۶.۱ استراتژی Cache

- فایل‌های versioned مانند CSS، فونت و آیکون: cache-first.
- HTML shell: network-first با fallback کنترل‌شده به cache.
- درخواست‌های API در فاز Sync: network-first؛ پاسخ‌های حساس مالی بدون سیاست صریح cache نمی‌شوند.
- داده IndexedDB از طریق Service Worker cache نمی‌شود؛ Storage مستقل است.

## ۲۶.۲ نصب و به‌روزرسانی

- `manifest.json` شامل name، short_name، icons، start_url، scope و display است.
- Service Worker فقط در فاز ۱۶ فعال می‌شود. در فاز ۱ فایل `sw.js` صرفاً skeleton غیرعملیاتی است؛ فراخوانی `navigator.serviceWorker.register()` تا فاز ۱۶ ممنوع است و تست CI باید نبود registration را در فازهای ۱ تا ۱۵ بررسی کند.
- نسخه جدید ابتدا نصب و سپس با کنترل فعال‌سازی امن جایگزین می‌شود.
- هنگام وجود تغییر schema یا Saga ناتمام، برنامه نباید با reload اجباری باعث از دست رفتن عملیات شود.
- cache قدیمی فقط پس از تأیید فعال شدن نسخه جدید پاک می‌شود.

## ۲۶.۳ محدودیت آفلاین

- آفلاین بودن UI به معنی تضمین دوام دائمی IndexedDB نیست.
- فضای ذخیره‌سازی ممکن است توسط مرورگر پاک یا محدود شود.
- نمایش وضعیت backup و هشدار کمبود فضا الزامی است.
- عملیات وابسته به سرور در حالت آفلاین باید در صف pending قرار گیرد و وضعیت آن برای کاربر شفاف باشد.

---

# بخش ۲۷ — Storage Adapters

## ۲۷.۱ قرارداد عمومی

`core/storage/storage.js` interface را تعریف می‌کند. adapterها باید قرارداد یکسان و رفتار خطای قابل پیش‌بینی داشته باشند.

API پایه:

```js
storage.get(storeName, key, context);
storage.put(storeName, record, context);
storage.add(storeName, record, context);
storage.remove(storeName, key, context);
storage.query(storeName, querySpec, context);
storage.transaction(storeNames, mode, callback, context);
storage.subscribe(storeName, querySpec, listener, context);
storage.close();
```

## ۲۷.۲ الزامات قرارداد

- context شامل tenant و در صورت لزوم branch است؛ نبود آن برای store دامنه‌ای خطاست.
- adapter خودش scope را اعمال می‌کند و به فیلتر UI اعتماد نمی‌کند.
- `add` باید unique constraint را رعایت کند؛ `put` جایگزینی را فقط در موارد مجاز انجام می‌دهد.
- transaction چند store را در یک تراکنش محلی کوتاه و مشخص پشتیبانی می‌کند.
- callback تراکنش نباید `await` عملیات شبکه، timer یا کار طولانی داشته باشد؛ تراکنش IndexedDB ممکن است در زمان انتظار غیرفعال شود.
- durability policy در حد قابلیت مرورگر درخواست می‌شود؛ تضمین مطلق در همه مرورگرها ادعا نمی‌شود.
- adapter باید quota error، abort، blocked upgrade، versionchange و unavailable را به error code استاندارد تبدیل کند.
- query از index و cursor پشتیبانی می‌کند.
- subscribe باید unsubscribe و مدیریت lifecycle داشته باشد.
- ترتیب و semantics بین adapterها باید با contract test یکسان باشد.

## ۲۷.۳ Adapterها

- `indexeddb.js`: adapter اصلی مرورگر.
- `memory.js`: تست unit/integration؛ باید semantics unique و transaction را تا حد قرارداد شبیه‌سازی کند.
- `rest.js`: آینده؛ backend authority و authorization سمت سرور.
- `sqlite.js`: آینده؛ موبایل/Capacitor.

## ۲۷.۴ Atomic Local Commit

برای هر عملیات مالی، ثبت سند دامنه، ledger entry و Outbox مربوط باید در یک transaction محلی انجام شود، تا حدی که در یک پایگاه محلی قرار دارند. مراحل خارجی یا طولانی در Sagaهای جدا و قابل جبران انجام می‌شوند.

---

# بخش ۲۸ — Logger

- سطح‌ها: `debug`, `info`, `warn`, `error`.
- سطح پیش‌فرض: `info`.
- debug mode از Settings خوانده می‌شود؛ در production به‌صورت پیش‌فرض خاموش است.
- خروجی توسعه به console؛ خطاهای عملیاتی به sink امن و محدود.
- رویدادهای حساس به Audit Log ارسال می‌شوند، نه تمام logهای عادی.
- فیلدهای حساس مانند password، token، DEK، Recovery Key، اطلاعات کامل کارت و داده شخصی غیرضروری باید redact شوند.
- Logger نباید exception پرتاب‌شده خودش را به حلقه بی‌نهایت گزارش خطا تبدیل کند.
- در فاز backend، ارسال log با batch، retry محدود و سیاست privacy انجام می‌شود.

---

# بخش ۲۹ — Currency Base Unit

## ۲۹.۱ مدل ارز

هر ارز دارای metadata مستقل است:

- `currency_code` مانند IRR یا EUR.
- `minor_unit_exponent` تعداد رقم اعشار واحد خرد؛ برای ریال ۰ و برای EUR معمولاً ۲.
- `base_unit_name` و `display_units` برای نمایش انسانی.
- `rounding_mode` سیاست گرد کردن.
- `cash_rounding_increment` در صورت وجود قانون گرد کردن نقدی.

## ۲۹.۲ ریال و تومان

- اگر ارز پایه IRR باشد، واحد ذخیره‌سازی ریال است و exponent آن صفر است.
- نمایش تومان صرفاً display conversion است؛ هر ۱ تومان برابر ۱۰ ریال است، نه ۱۰۰ ریال.
- تبدیل ریال/تومان باید در `currency_format.js` و با سیاست parse/format صریح انجام شود. API ورودی اجباری به شکل `parseMajor(input, currencyCode, inputUnit)` است؛ `inputUnit` باید صریحاً `IRR` یا `IRT` باشد و مقدار پیش‌فرض/حدس خودکار ممنوع است.
- ورودی کاربر باید مشخص کند مبلغ بر اساس ریال وارد شده یا تومان؛ حدس زدن واحد ممنوع.
- اعداد اعشاری تومان در صورت نیاز باید با calculator و قواعد اعتبارسنجی تبدیل شوند.
- برای EUR و سایر ارزها exponent از metadata ارز خوانده می‌شود؛ ثابت ۲ برای همه ارزها فرض نمی‌شود.

## ۲۹.۳ نرخ تبدیل

- نرخ تبدیل با منبع، زمان، واحد مبدا/مقصد و precision ثبت می‌شود.
- تبدیل نرخ ارز با محاسبه سود/زیان تسعیر اشتباه نشود.
- نرخ تاریخی سند باید همراه سند ثبت شود تا گزارش گذشته با تغییر نرخ امروز عوض نشود.
- تغییر base_currency پس از ثبت تراکنش مالی، تغییر ساده تنظیمات نیست و نیازمند migration/تبدیل حسابداری مستند است.

---

# بخش ۳۰ — i18n Fallback

زنجیره fallback:

1. زبان انتخاب‌شده کاربر.
2. زبان مرجع `en`.
3. کلید خام ترجمه مانند `invoice.created`.

قواعد:

- اگر فایل زبان بارگذاری نشود، warning ثبت و fallback اجرا می‌شود.
- اگر کلید در زبان کاربر نباشد، از en استفاده می‌شود.
- اگر کلید در en هم نباشد، کلید خام برگردانده و در محیط توسعه خطای lint گزارش می‌شود.
- placeholderهای ترجمه باید با هم سازگار باشند.
- ترجمه نباید با concatenation رشته‌ای برای ساخت جمله انجام شود؛ از interpolation استفاده شود.
- fallback نباید باعث انتخاب یا ذخیره خودکار زبان جدید شود.

---

# بخش ۳۱ — Payload رویدادها

تمام payloadهای زیر داخل envelope بخش ۳ قرار می‌گیرند. زمان و شناسه‌های عمومی envelope در payload تکرار نمی‌شوند مگر برای سازگاری نسخه‌ای.

| رویداد | فیلدهای payload اصلی |
|---|---|
| `invoice.created` | `invoice_id`, `customer_id`, `business_date`, `currency_code`, `total_minor`, `lines[]` شامل `line_id`, `item_id`, `qty`, `unit_price_minor`, `line_total_minor`, `tax_minor`, `discount_minor` |
| `invoice.cancelled` | `invoice_id`, `original_version`, `reversal_id`, `reason_code`, `reason_text`, `reversed_line_refs[]`, `reversal_total_minor` |
| `invoice.corrected` | `invoice_id`, `original_version`, `new_version`, `correction_id`, `changes[]`, `reversal_refs[]`, `replacement_refs[]` |
| `payment.received` | `payment_id`, `customer_id`, `amount_minor`, `currency_code`, `account_id`, `payment_method`, `ledger_entry_id`, `source_document_id` |
| `payment.made` | `payment_id`, `supplier_id`, `amount_minor`, `currency_code`, `account_id`, `ledger_entry_id`, `source_document_id` |
| `cheque.registered` | `cheque_id`, `customer_id`, `amount_minor`, `currency_code`, `due_date`, `status`, `source_document_id` |
| `cheque.settled` | `cheque_id`, `settlement_id`, `account_id`, `amount_minor`, `currency_code`, `settled_at` |
| `cheque.cancelled` | `cheque_id`, `reason_code`, `reversal_id`, `original_version` |
| `return.created` | `return_id`, `invoice_id`, `customer_id`, `lines[]`, `total_minor`, `currency_code`, `stock_disposition`, `ledger_entry_id` |
| `purchase.created` | `purchase_id`, `supplier_id`, `lines[]`, `total_minor`, `currency_code`, `stock_movement_ids[]`, `ledger_entry_id` |
| `stock.moved` | `movement_id`, `item_id`, `qty`, `unit_id`, `direction`, `reason_code`, `ref_type`, `ref_id`, `balance_version` |
| `stock.adjusted` | `adjustment_id`, `item_id`, `old_qty`, `new_qty`, `reason_code`, `stock_movement_id` |
| `stocktake.done` | `stocktake_id`, `counted_items[]`, `variance_movement_ids[]` |
| `transfer.done` | `transfer_id`, `from_branch`, `to_branch`, `items[]`, `out_movement_ids[]`, `in_movement_ids[]` |
| `expense.recorded` | `expense_id`, `category_id`, `amount_minor`, `currency_code`, `payment_status`, `account_id`, `business_date` |
| `customer.created` | `customer_id`, `customer_code`, `display_name` |
| `customer.updated` | `customer_id`, `entity_version`, `changed_fields[]`؛ بدون افشای غیرضروری مقدار حساس |
| `customer.archived` | `customer_id`, `reason_code`, `open_balance_minor` |
| `product.created` | `product_id`, `sku`, `unit_id` |
| `supplier.created` | `supplier_id`, `supplier_code` |
| `user.created` | `user_id`, `role_id` |
| `price.changed` | `customer_id`, `product_id`, `old_price_minor`, `new_price_minor`, `currency_code`, `effective_from` |
| `summary.updated` | `summary_name`, `scope_key`, `entity_id`, `projection_version`, `source_event_id` |
| `transaction.failed` | `saga_name`, `saga_id`, `step_id`, `error_code`, `retryable`, `compensation_status` |
| `backup.completed` | `backup_id`, `schema_version`, `manifest_hash`, `size_bytes`, `encrypted` |
| `sync.conflict` | `entity_type`, `entity_id`, `local_version`, `remote_version`, `conflict_type`, `resolution_status` |

## ۳۱.۱ قواعد Payload

- رویداد باید payload کافی برای مصرف‌کننده و تشخیص نسخه داشته باشد؛ از اتکا به داده mutable و بدون version پرهیز شود.
- برای compensation، رویداد/Journal باید reference پایدار به سند اصلی، نسخه اصلی و سند معکوس‌کننده داشته باشد.
- ذخیره before/after کامل فقط در صورت نیاز و با سیاست privacy انجام شود؛ در غیر این صورت snapshot canonical یا reference نسخه‌دار کافی است.
- مقدار پول با واحد خرد و `currency_code` منتقل می‌شود؛ مبلغ بدون currency ممنوع.
- quantity و unit باید با دقت تعریف‌شده و بدون floating point مبهم ذخیره شوند.
- تغییر payload breaking change است و نیازمند افزایش `schema_version` و مسیر سازگاری است.

---

# بخش ۳۲ — چک‌لیست سازگاری

## ۳۲.۱ ساختاری

- [ ] هر ماژول `index.js` دارد.
- [ ] import بین ماژول‌ها فقط از public API است.
- [ ] Core از Modules/Plugins import نمی‌کند.
- [ ] dependency cycle وجود ندارد.
- [ ] Plugin loader و registry از Core registry تفکیک شده‌اند.

## ۳۲.۲ مالی و تراکنش

- [ ] محاسبه پولی فقط از calculator انجام می‌شود.
- [ ] عملیات مالی فقط از Coordinator/Saga انجام می‌شود.
- [ ] idempotency key پایدار و canonical است.
- [ ] دو اجرای هم‌زمان یک فرمان، اثر تکراری ایجاد نمی‌کنند.
- [ ] سند، ledger و Outbox در commit محلی اتمیک ثبت می‌شوند.
- [ ] compensation فقط اثر همان operation را جبران می‌کند.
- [ ] هیچ سند مالی با LWW حذف/جایگزین نمی‌شود.

## ۳۲.۳ Storage و امنیت

- [ ] tenant/branch در هر query و write کنترل می‌شود.
- [ ] indexها و unique constraintها تعریف شده‌اند.
- [ ] هیچ query دامنه‌ای بدون tenant context اجرا نمی‌شود.
- [ ] کلید رمزنگاری hardcode نیست.
- [ ] طرح بازیابی کلید مستند و آزموده شده است.
- [ ] ورودی کاربر validate و خروجی UI escape می‌شود.
- [ ] permission در مرز سرویس بررسی می‌شود.
- [ ] داده حساس در log قرار نمی‌گیرد.

## ۳۲.۴ رویداد و Summary

- [ ] event envelope کامل است.
- [ ] رویداد مالی از Outbox پایدار dispatch می‌شود.
- [ ] Inbox/processed event dedupe دارد.
- [ ] Summary فقط از Summary Core نوشته می‌شود.
- [ ] Summary از منبع اصلی قابل rebuild است.

## ۳۲.۵ تست و مستندات

- [ ] unit و integration test جدید وجود دارد.
- [ ] تست crash recovery و concurrency متناسب اجرا شده است.
- [ ] `npm run lint` پاس است.
- [ ] `npm run lint:i18n` پاس است.
- [ ] Build پاس است.
- [ ] رویداد جدید در events.js و بخش ۳۱ ثبت شده است.
- [ ] store/index جدید در بخش ۱۰ و schema ثبت شده است.
- [ ] کد خطای جدید در codes.js و بخش ۲۴ ثبت شده است.
- [ ] migration و روش بازیابی مستند شده است.

---

# بخش ۳۳ — قوانین Commit Message

فرمت:

```text
<type>(<scope>): <subject>
```

نوع‌های مجاز:

- `feat`: قابلیت جدید.
- `fix`: رفع باگ، از جمله امنیت.
- `refactor`: بازسازی بدون تغییر رفتار بیرونی.
- `docs`: مستندات.
- `test`: تست.
- `chore`: نگهداری و وابستگی‌ها.
- `style`: قالب‌بندی.
- `perf`: بهبود کارایی.

قواعد:

- `security` نوع نیست؛ scope است: `fix(security): ...`.
- scope نام ماژول یا لایه است.
- subject کوتاه، امری و بدون نقطه پایانی است.
- بدنه commit چرایی تغییر را توضیح می‌دهد.
- footer در صورت نیاز: `Refs: #123` یا `BREAKING CHANGE: ...`.
- commit تغییر مالی بدون تست ممنوع است.
- commit با lint یا lint:i18n ناموفق ممنوع است.
- در تیم چندنفره، تغییر main از طریق PR انجام می‌شود.
- در تیم تک‌نفره commit مستقیم مجاز است، مشروط به تست.

نمونه:

```text
feat(invoices): add versioned invoice event
fix(calculator): correct minor unit conversion
refactor(storage): enforce tenant scoped queries
fix(security): add recoverable data key wrapping
test(saga): cover crash after local commit
docs(architecture): clarify outbox delivery semantics
```

---

# بخش ۳۴ — Onboarding Flow

`modules/identity/onboarding/onboarding.js` مسئول راه‌اندازی اولیه است.

## ۳۴.۱ مراحل

1. ایجاد tenant و شناسه یکتا.
2. ایجاد کاربر admin و ثبت امن password hash.
3. ساخت Data Encryption Key و تنظیم wrapper رمز؛ ارائه Recovery Key در صورت فعال بودن رمزنگاری قابل بازیابی.
4. پیشنهاد زبان مطابق بخش ۸.۲ از زبان‌های پشتیبانی‌شده مرورگر انتخاب می‌شود؛ در نبود تطبیق، `en` پیشنهاد می‌شود. کاربر باید انتخاب را تأیید کند و پس از ذخیره، انتخاب او بر تشخیص مرورگر مقدم است.
5. انتخاب ارز پایه و واحد نمایش؛ برای نمونه IRR با نمایش ریال یا تومان.
6. تنظیمات مالی اولیه، سال مالی و سیاست گرد کردن.
7. ایجاد branch پیش‌فرض؛ اجباری.
8. تنظیم منطقه زمانی و آغاز روز کاری.
9. ثبت وضعیت `onboarding_completed`.

## ۳۴.۲ قواعد

- Onboarding یک فرایند stateful و قابل resume است.
- هر مرحله با Saga/Journal یا checkpoint پایدار ثبت می‌شود.
- اگر برنامه بسته شود، از آخرین مرحله تأییدشده ادامه می‌دهد.
- ساخت tenant، admin و branch باید در برابر اجرای مجدد idempotent باشد.
- Recovery Key در log یا Storage عادی ذخیره نمی‌شود.
- تغییر ارز پایه پس از ایجاد تراکنش مالی نیازمند فرایند تبدیل رسمی است.
- Onboarding تا زمانی که تنظیمات ضروری کامل نشده، برنامه را وارد عملیات مالی نمی‌کند.

---

# بخش ۳۵ — Multi-branch

## ۳۵.۱ مدل داده

- هر رکورد دامنه‌ای tenant-scoped دارای `tenant_id` است.
- رکوردهای عملیاتی branch-scoped دارای `branch_id` اجباری هستند.
- store `branches` شامل `id`, `tenant_id`, `name`, `code`, `is_default`, `status`, `created_at`, `entity_version` است.
- هر tenant حداقل یک branch فعال و یک branch پیش‌فرض دارد.
- `branch_id` در رکورد نگهداری و در indexهای مرکب استفاده می‌شود؛ prefix رشته‌ای سه‌تکه اجباری نیست.
- تنظیم branch فعال در session/context کاربر نگهداری می‌شود؛ branch انتخابی UI به‌تنهایی مجوز دسترسی ایجاد نمی‌کند.

## ۳۵.۲ قواعد عملیاتی

- Summaryهای branch-scoped کلید branch دارند.
- inventory به تفکیک branch نگهداری می‌شود.
- انتقال بین شعبه با سند transfer شامل movement خروج و ورود مرتبط انجام می‌شود؛ تغییر مستقیم branch رکورد موجودی ممنوع.
- گزارش‌ها scope شعبه را صریح می‌گیرند: یک شعبه، چند شعبه مجاز یا کل tenant.
- دسترسی کاربر به branchها جدا از role کلی تعریف می‌شود.
- تغییر branch فعال باید در queryهای بعدی اعمال شود و داده cache شده branch قبلی پاک/تفکیک شود.
- حذف branch دارای سند تاریخی ممنوع است؛ فقط archive و بستن فعالیت مجاز است.

## ۳۵.۳ ترکیب Tenant و Branch

`tenant_id` مرز امنیتی اصلی است؛ `branch_id` محدوده داده درون tenant است. هیچ query نباید فقط با branch_id جست‌وجو کند. ترکیب scope باید از context معتبر دریافت شود و در adapter و لایه permission بررسی گردد.

---

# بخش ۳۶ — Permissions Matrix

## ۳۶.۱ مدل مجوز

هر مجوز ترکیبی از resource، action و scope است:

- `resource`: مانند `invoices`, `customers`, `payments`, `reports`, `settings`, `users`, `inventory`.
- `action`: `read`, `create`, `update`, `delete`, `archive`, `export`, `print`, `approve`, `reverse`, `manage`.
- `scope`: tenant، branch مشخص یا مجموعه branchهای مجاز.
- `conditions`: محدودیت‌هایی مانند سقف مبلغ، وضعیت سند یا مالکیت رکورد.

API مرکزی:

```js
permissions.check({
  user,
  action: 'payment.create',
  resource: 'payments',
  tenantId,
  branchId,
  record
});
```

## ۳۶.۲ نقش‌های پیش‌فرض

| نقش | دسترسی پایه |
|---|---|
| `admin` | همه مجوزهای tenant؛ مدیریت کاربران و تنظیمات، با ثبت audit |
| `manager` | عملیات و گزارش‌ها؛ بدون مدیریت امنیتی/مالکیت tenant مگر اعطای صریح |
| `accountant` | اسناد مالی، پرداخت، هزینه و گزارش مالی؛ بدون مدیریت کاربران |
| `operator` | خواندن و ایجاد عملیات مجاز؛ بدون حذف/ابطال یا اصلاح مالی بدون مجوز ویژه |
| `viewer` | فقط read در scope تعیین‌شده |

این نقش‌ها template هستند؛ مجوز نهایی از role assignment و branch scope محاسبه می‌شود.

## ۳۶.۳ قواعد قطعی

- deny-by-default: مجوز تعریف‌نشده رد می‌شود.
- بررسی permission در middleware/service boundary انجام می‌شود؛ مخفی کردن دکمه در UI کافی نیست.
- permission باید tenant و branch را بررسی کند.
- عملیات `reverse`, `approve`, `delete`, `export` مجوزهای جداگانه دارند.
- سند مالی ثبت‌شده معمولاً حذف نمی‌شود؛ اصلاح با reversal/correction انجام می‌شود.
- دسترسی admin نیز audit می‌شود.
- کاربر نمی‌تواند با تغییر payload، `tenant_id` یا `branch_id` به محدوده دیگر دسترسی پیدا کند.
- permission cache باید با تغییر role یا scope invalidate شود.
- تست منفی برای هر role و branch اجباری است.

---

# ضمیمه A — تصمیم‌های معماری تثبیت‌شده در نسخه 4.3.1 (پایه)

1. **Exactly-once effect به‌جای exactly-once delivery:** انتقال رویداد ممکن است تکراری باشد؛ شناسه پایدار و dedupe اثر را یکتا می‌کند.
2. **Outbox اتمیک:** تغییر دامنه و پیام خروجی در یک تراکنش محلی ثبت می‌شوند.
3. **Saga کوتاه‌مرحله‌ای:** تراکنش IndexedDB در طول کل Saga باز نمی‌ماند.
4. **Recovery مبتنی بر شواهد:** recovery وضعیت منبع را بررسی می‌کند؛ pending همیشه به معنی rollback نیست.
5. **پول با exponent ارز:** IRR دارای صفر رقم اعشار در واحد پایه است؛ تومان display unit با نسبت ۱۰ ریال است.
6. **Ledger منبع حقیقت:** Summary قابل بازسازی و صرفاً projection است.
7. **Tenant و Branch مجزا:** tenant مرز امنیتی و branch محدوده عملیاتی است.
8. **مالی بدون LWW:** اسناد مالی با reversal/correction و reconciliation مدیریت می‌شوند.
9. **کلید داده قابل بازیابی:** DEK مستقل و wrapperهای رمز/Recovery Key مجزا هستند؛ از دست دادن هر دو مسیر بازیابی به معنی عدم تضمین بازیابی است.
10. **Migration با checkpoint:** rollback خودکار فقط برای migration برگشت‌پذیر و آزموده‌شده مجاز است.
11. **Storage contract صریح:** transaction، unique، index، cursor، quota و lifecycle بخشی از قراردادند.
12. **PWA بدون تضمین دوام مطلق:** backup خارجی و آزمون restore ضروری است.


# بخش ۳۷ — تصمیم‌های نهایی اجرایی و معیارهای پذیرش

این بخش تصمیم‌های لازم برای جلوگیری از تفسیر متفاوت در زمان پیاده‌سازی را تثبیت می‌کند. موارد این بخش توصیه اختیاری نیستند؛ هر تغییر باید با ADR نسخه‌دار، بررسی اثر و به‌روزرسانی تست‌ها انجام شود. هیچ ماژول عملیاتی تا وقتی قراردادهای مرتبط این بخش و معیار خروج فاز مربوط را پاس نکرده‌اند، آماده تحویل محسوب نمی‌شود.

## ۳۷.۱ قرارداد قطعی ورود پول و ریال/تومان

- واحد ذخیره‌سازی ارز پایه `IRR`، ریال صحیح با exponent صفر است. تومان فقط واحد ورود/نمایش با نسبت دقیق `1 IRT = 10 IRR` است.
- امضای اجباری API: `money.parseMajor(input, currencyCode, inputUnit)`؛ `inputUnit` باید مقدار صریح از metadata ارز باشد و برای IRR فقط `IRR` یا `IRT` پذیرفته شود. نبودن واحد، مقدار ناشناخته یا واحد ناسازگار خطای validation است.
- هیچ ماژولی مجاز نیست ورودی مبلغ را با `Number`, `parseFloat`, ضرب دستی یا تبدیل رشته‌ای خارج از calculator به مبلغ ذخیره‌شدنی تبدیل کند.
- تمام فرم‌ها باید واحد ورودی را کنار فیلد مبلغ نشان دهند. تغییر واحد ورودی باید آشکار و قابل مشاهده باشد؛ تشخیص واحد از تعداد رقم یا متن کاربر ممنوع است.
- `formatMinor` واحد نمایش را جدا از واحد ذخیره‌سازی دریافت می‌کند. مقدار نمایشی هرگز دوباره به‌عنوان مقدار ذخیره‌سازی استفاده نمی‌شود.
- تست integration اجباری: ورودی `30,000` با `currencyCode='IRR'` و `inputUnit='IRT'` باید دقیقاً `300000` ریال ذخیره کند؛ همان رشته با `inputUnit='IRR'` باید `30000` ریال شود. تست round-trip و رد واحد نامشخص نیز اجباری است.

## ۳۷.۲ ماتریس تصمیم Crash Recovery برای Saga

اصل عمومی: `step_pending` به‌تنهایی نمی‌گوید مرحله انجام شده یا نشده است. recovery باید منبع اصلی را با `operation_id` بخواند. اگر وضعیت منبع قابل اثبات نیست یا شواهد متناقض‌اند، اقدام `manual_review` است؛ حدس زدن ممنوع.

| Saga | نقطه توقف/آخرین اثر قابل اثبات | اقدام | دلیل و شرط |
|---|---|---|---|
| `INVOICE_CREATE` | پیش از commit سند invoice | `resume` | اجرای مرحله ایجاد با همان `operation_id` و idempotency key |
| `INVOICE_CREATE` | invoice و Outbox در یک commit ثبت شده‌اند؛ Journal هنوز `step_done` نیست | `resume` | خواندن invoice با `operation_id` و تکمیل Journal؛ ایجاد مجدد ممنوع |
| `INVOICE_CREATE` | invoice ثبت شده؛ stock movement هنوز وجود ندارد | `resume` | ثبت movement با شناسه یکتای همان مرحله، اگر سیاست موجودی این سند آن را لازم بداند |
| `INVOICE_CREATE` | stock movement ثبت شده؛ Journal مرحله stock کامل نشده | `resume` | جست‌وجوی movement با `operation_id`؛ اگر موجود است فقط Journal تکمیل شود |
| `INVOICE_CREATE` | invoice و stock ثبت شده؛ ledger entry وجود ندارد | `resume` | ثبت ledger با source document یکتا؛ اثر تکراری ممنوع |
| `INVOICE_CREATE` | invoice، stock و ledger همگی ثبت شده‌اند؛ projection عقب است | `resume` | Outbox/Projection دوباره dispatch شود؛ سند مالی rollback نشود |
| `INVOICE_CREATE` | شکست قطعی کسب‌وکاری پس از ثبت invoice و پیش از تکمیل مراحل ضروری | `compensate` | فقط با reversal/correction سندی و جبران اثرهای ثبت‌شده؛ حذف خاموش ممنوع |
| `INVOICE_CREATE` | شواهد invoice/stock/ledger متناقض یا منبع غیرقابل‌دسترسی | `manual_review` | هیچ do/undo خودکار مجاز نیست |
| `PAYMENT_RECEIVE` | payment و Outbox ثبت شده، ledger هنوز ثبت نشده | `resume` | ledger با source payment یکتا ثبت شود |
| `PAYMENT_RECEIVE` | payment و ledger ثبت شده، Summary عقب است | `resume` | Projection از Outbox تکمیل شود |
| `PAYMENT_RECEIVE` | پرداخت اشتباه یا نامعتبر پس از ثبت قطعی تشخیص داده شده | `compensate` | ثبت reversal/refund مطابق سیاست مالی؛ حذف payment ممنوع |
| `RETURN_CREATE` | return ثبت شده، stock/ledger یکی از آن‌ها ناقص است | `resume` | اثر ناقص با operation id یکتا تکمیل شود |
| `PURCHASE_CREATE` | purchase ثبت شده و stock یا supplier ledger ناقص است | `resume` | مرحله ناقص ادامه یابد؛ اثر قبلی dedupe شود |
| `STOCK_TRANSFER` | خروج مبدا ثبت شده ولی ورود مقصد هنوز ثبت نشده | `resume` | مقصد با transfer_id مشترک ثبت شود؛ اگر مقصد قابل دسترسی نیست Saga در حالت pending باقی بماند |
| هر Saga | undo قبلی شکست خورده یا عملیات بعدی روی همان aggregate انجام شده و جبران امن قابل اثبات نیست | `manual_review` | جلوگیری از بازنویسی وضعیت جدیدتر |

قواعد تکمیلی:
- ماتریس بالا حداقل قرارداد است؛ هر Saga جدید باید پیش از merge جدول متناظر خود را اضافه کند.
- `resume` و `compensate` هر دو با همان شناسه‌های پایدار مرحله اجرا می‌شوند.
- compensation عملیات معکوس‌کننده جدید است، نه پاک کردن رکورد تاریخی.
- اقدام `manual_review` باید علت، شواهد، شناسه اسناد و اقدام پیشنهادی را ثبت کند؛ ادامه خودکار ممنوع است.

## ۳۷.۳ محدودیت زنجیره EventBus و جلوگیری از حلقه خطا

- هر dispatch دارای `event_chain_id`, `correlation_id` و `chain_depth` است. رویداد ریشه depth صفر دارد؛ رویداد مشتق‌شده یک واحد به depth اضافه می‌کند.
- `MAX_EVENT_CHAIN_DEPTH = 5` است. رویدادی که از این حد عبور کند dispatch نمی‌شود و با کد `EVENT_CHAIN_LIMIT` در Logger ثبت می‌شود.
- خطای handler فقط یک `event.handler_failed` برای همان failure تولید می‌کند. خود handlerهای `event.handler_failed` در صورت شکست فقط به Logger/diagnostics گزارش می‌شوند و حق تولید مجدد `event.handler_failed` ندارند.
- `event.handler_failed` نباید به handler اصلی شکست‌خورده route شود؛ subscriptionهای آن باید صریح و محدود باشند.
- شکست گزارشگر خطا نباید dispatch اصلی را وارد recursion کند. گزارش fallback در حافظه محدود و سپس Logger مجاز است.
- تست اجباری: handler که برای هر event یک event جدید منتشر می‌کند باید در depth پنج متوقف شود؛ handler خطادار `event.handler_failed` نباید زنجیره ثانویه بسازد.

## ۳۷.۴ Claim اتمیک و پردازش چندتب

- برای گرفتن claim یکتا در IndexedDB از `objectStore.add(record)` استفاده می‌شود، نه `put`. کلید unique باید در schema تعریف شده باشد.
- اگر `add` با `ConstraintError` شکست خورد، این شکست به معنی «claim قبلاً گرفته شده» است؛ caller باید رکورد claim را بخواند و وضعیت/مالک/lease آن را بررسی کند، نه اینکه عملیات را بدون claim ادامه دهد.
- `put` فقط برای به‌روزرسانی رکوردی مجاز است که مالکیت claim قبلاً اثبات شده باشد.
- lease دارای `owner_id`, `expires_at`, `heartbeat_at` و `fencing_token` افزایشی است. مالک قدیمی پس از انقضای lease و صدور fencing token جدید حق commit ندارد.
- `BroadcastChannel` فقط برای آگاهی‌رسانی و کاهش رقابت است؛ قفل/claim معتبر باید در IndexedDB enforce شود.
- تست integration با دو tab/دو connection هم‌زمان باید ثابت کند فقط یک claimant برنده می‌شود و اثر دامنه دوبار commit نمی‌شود.

## ۳۷.۵ Restore staging و فعال‌سازی generation

- IndexedDB قابلیت rename یا atomic swap دو database را ارائه نمی‌کند؛ عبارت «تعویض اتمیک database» در این معماری ممنوع است.
- Restore در همان database و با `generation_id` جدید انجام می‌شود. تمام storeهای دامنه‌ای باید `generation_id` را در کلید یا indexهای لازم داشته باشند؛ query فقط generation فعال را می‌خواند.
- مراحل: ایجاد generation غیرفعال → import batchها → اعتبارسنجی hash/count/relationship/financial invariants → ثبت restore journal به حالت `verified` → بستن writerهای عادی و گرفتن restore lock → تغییر `active_generation_id` در یک تراکنش کوتاه IndexedDB → بازگشایی سرویس‌ها روی generation جدید.
- تغییر pointer و ثبت وضعیت `activated` باید در همان تراکنش metadata انجام شود. این تراکنش کوتاه، نقطه commit فعال‌سازی است.
- اگر برنامه پیش از تغییر pointer crash کند، generation قبلی فعال می‌ماند و staging قابل پاک‌سازی/ادامه است. اگر پس از commit pointer crash کند، startup از metadata می‌فهمد generation جدید فعال است و همان را باز می‌کند.
- generation قبلی تا پایان health check و تأیید موفقیت restore نگهداری می‌شود؛ حذف آن مرحله جداگانه و پس از backup/تأیید مجاز است.
- هیچ مسیر کد نباید نام store یا generation فعال را از localStorage حدس بزند. `active_generation_id` فقط از metadata پایدار IndexedDB خوانده می‌شود.

## ۳۷.۶ قرارداد نسخه Schema

- دو نسخه مجزا تعریف می‌شود: `idb_database_version` برای تغییر ساختاری object store/indexهای IndexedDB و `app_schema_version` برای migrationهای منطقی داده.
- منبع حقیقت `app_schema_version`، رکوردی با key=`app_schema_version` داخل object store `meta` است؛ object store جداگانه‌ای به نام `schema_version` ایجاد نمی‌شود. منبع حقیقت نسخه ساختاری، `db.version` خود IndexedDB است.
- در startup، برنامه ابتدا database را بدون تعیین نسخه بالاتر باز می‌کند، `db.version` و رکورد meta را می‌خواند و سپس در صورت نیاز با نسخه هدف، upgrade ساختاری کنترل‌شده انجام می‌دهد؛ migration داده‌ای پس از ثبت سرویس migration اجرا می‌شود. در اولین نصب، نبودن رکورد meta فقط وقتی پذیرفته است که database خالی و بدون داده دامنه باشد؛ در غیر این صورت safe maintenance لازم است.
- `localStorage` فقط می‌تواند cache/hint برای نمایش یا diagnostics باشد؛ هرگز مبنای تصمیم migration یا اجازه اجرای برنامه نیست.
- اگر `db.version` و metadata با یکدیگر ناسازگار باشند، برنامه وارد حالت safe maintenance می‌شود، backup/diagnostics را حفظ می‌کند و از اجرای عملیات دامنه جلوگیری می‌کند.
- migrationهای ساختاری IndexedDB باید در `onupgradeneeded` کوتاه و صرفاً شامل ایجاد/تغییر store/index باشند؛ پردازش حجیم داده در migration batch پس از باز شدن DB انجام می‌شود.

## ۳۷.۷ پیوستگی Hash Chain در آرشیو Audit

- store مستقل `archive_checkpoints` اضافه می‌شود.
- هر checkpoint حداقل شامل `tenant_id`, `archive_id`, `first_sequence`, `last_sequence`, `first_event_hash`, `last_event_hash`, `previous_checkpoint_hash`, `archive_manifest_hash`, `created_at`, `algorithm_version` و `signature` است.
- آرشیو فقط پس از hash/verify کامل ساخته و سپس به‌عنوان immutable ثبت می‌شود. رکوردهای فعال پس از تأیید archive و checkpoint حذف یا compact می‌شوند؛ حذف پیش از verify ممنوع است.
- اولین رکورد بعد از مرز آرشیو باید `previous_hash` برابر `last_event_hash` آرشیو قبلی داشته باشد. checkpoint جدید نیز به hash checkpoint قبلی متصل است.
- ابزار verify باید زنجیره را از genesis یا آخرین checkpoint مورد اعتماد تا انتهای آرشیو و سپس رکوردهای فعال بررسی کند. checkpoint بدون manifest/hash قابل دریافت، معتبر محسوب نمی‌شود.

## ۳۷.۸ Retention و Rebuild برای Inbox و Summary

- برای Inbox، حذف شناسه فقط وقتی مجاز است که producer watermark پایدار و قابل‌اعتماد اعلام کند و تمام consumerهای مربوطه آن را تأیید کرده باشند؛ replay قدیمی‌تر از watermark باید از پروتکل رد شود.
- برای Summary، هر projection دارای `projection_version` و `generation_id` است. rebuild در generation جدید انجام می‌شود و پس از reconcile/verify، pointer فعال عوض می‌شود.
- markerهای `summary_processed_events` متعلق به generation قدیمی فقط پس از فعال‌سازی موفق generation جدید و پایان بازه rollback حذف می‌شوند.
- دوره ثابت ۳۰ روزه به‌تنهایی مبنای حذف نیست. اگر سیستم هنوز امکان replay رویداد قدیمی را دارد، dedupe marker متناظر باید باقی بماند.
- منبع بازسازی ledger و اسناد اصلی است؛ processed markerها صرفاً مانع تکرار اثر در یک projection مشخص‌اند.

## ۳۷.۹ قرارداد قطعی emitAsync

- `emitAsync(eventName, envelope)` همه handlerهای مستقل همان event را اجرا می‌کند و نتیجه را با semantics معادل `Promise.allSettled` برمی‌گرداند.
- شکل نتیجه: `{ status: 'completed', fulfilled: [{ handlerId, value }], rejected: [{ handlerId, error }] }`.
- شکست یک handler باعث reject شدن کل `emitAsync` نمی‌شود و مانع اجرای handlerهای مستقل دیگر نیست.
- خطاها باید در `rejected` و Logger ثبت شوند. caller موظف است در صورت اهمیت کسب‌وکاری، نتیجه rejected را بررسی و سیاست retry/manual review را اعمال کند.
- `emitAsync` تراکنش اتمیک، دوام پس از crash یا تضمین اجرای یک‌باره ایجاد نمی‌کند؛ برای این نیازها Outbox/Inbox و Saga استفاده می‌شود.

## ۳۷.۱۰ Composition Root و محل فایل‌های ورودی

- `app.js` و `index.html` در ریشه پروژه قرار دارند؛ `app.js` Composition Root است، نه بخشی از `core/**`.
- Composition Root مجاز است public entry pointهای Core و Modules را import و register کند؛ Core همچنان حق import کردن Modules یا Plugins را ندارد.
- `app.js` نباید شامل محاسبات، قواعد دامنه، query مستقیم به storeهای دامنه یا تصمیم مالی باشد.
- dependency graph باید در تست معماری بررسی کند که هیچ import از `core/**` به `modules/**` یا `plugins/**` وجود ندارد.

## ۳۷.۱۱ چرخه عمر PWA در فازها

- در فاز ۱، `manifest.json` و `sw.js` فقط فایل skeleton هستند. فایل `sw.js` نباید cache strategy عملیاتی داشته باشد و register کردن Service Worker ممنوع است.
- از فاز ۱ تا پایان فاز ۱۵، برنامه صرفاً SPA عادی است؛ وجود manifest به‌تنهایی اجازه نصب/کنترل offline توسط SW نمی‌دهد.
- در فاز ۱۶، پس از تکمیل تست cache، update، schema compatibility و recovery، registration فعال می‌شود.
- تست CI در فازهای ۱ تا ۱۵ باید عدم فراخوانی `navigator.serviceWorker.register` را اثبات کند؛ در فاز ۱۶ تست نصب/آپدیت/rollback cache روی مرورگر واقعی اجباری است.

## ۳۷.۱۲ ترتیب قطعی Bootstrap و Onboarding

ترتیب startup به این صورت است و جابه‌جایی آن نیازمند ADR است:

1. بارگذاری config ایستا و نمایش splash؛ هنوز UI عملیاتی mount نمی‌شود.
2. ساخت Storage Adapter و باز کردن IndexedDB؛ خواندن `db.version`, `app_schema_version` و `active_generation_id`.
3. ساخت Container و ثبت سرویس‌های Core، از جمله logger، error handler، event bus، storage، migration runner و coordinator.
4. ثبت declaration و migration providerهای Modules از طریق public API؛ در این مرحله listenerهای عملیاتی هنوز فعال نمی‌شوند.
5. اجرای structural upgrade لازم و سپس migrationهای داده‌ای به‌صورت batch/checkpoint؛ بررسی invariantهای schema.
6. اجرای Saga recovery با recovery matrix؛ Sagaهای manual_review فقط به diagnostics منتقل می‌شوند.
7. بازیابی و dispatch کنترل‌شده Outbox/Inbox و rebuildهای ضروری؛ قبل از UI عملیاتی، consistency gate باید پاس شود.
8. اعتبارسنجی و ثبت Plugins مجاز؛ Pluginها تا پایان migration و recovery اجازه اجرای hook عملیاتی ندارند.
9. خواندن وضعیت onboarding. اگر ناقص است، فقط UI مربوط به ادامه Onboarding mount می‌شود؛ اگر کامل است، UI اصلی mount می‌شود.
10. پس از mount، فعال‌سازی listenerهای UI و کارهای پس‌زمینه غیرمسدودکننده.

- اگر migration یا recovery به وضعیت مبهم برسد، برنامه وارد safe maintenance mode می‌شود؛ نباید UI مالی با داده نیمه‌بازیابی‌شده نمایش دهد.
- Onboarding قبل از UI اصلی اجرا می‌شود، اما خود Onboarding یک مسیر UI مستقل پس از آماده شدن Core، schema و recovery است.
- ثبت زبان پیشنهادی و انتخاب کاربر طبق بخش ۸.۲ و ۳۴ انجام می‌شود.

## ۳۷.۱۳ تست‌های اجباری پیش از تحویل

- Money: ورودی ۳۰٬۰۰۰ تومان → ذخیره ۳۰۰٬۰۰۰ ریال؛ ورودی ۳۰٬۰۰۰ ریال → ذخیره ۳۰٬۰۰۰ ریال؛ نبود inputUnit → رد؛ round-trip و مقادیر مرزی.
- Saga: crash در هر مرز `intent`, `do`, `step_done`, `outbox`, `ledger`؛ نتیجه مطابق recovery matrix و بدون اثر تکراری.
- EventBus: `allSettled` semantics، زنجیره حداکثر پنج سطح، عدم self-emit خطای handler_failed.
- Multi-tab: دو claimant هم‌زمان، ConstraintError، lease expiry و fencing token.
- Restore: crash پیش از verify، پس از verify و پیش/پس از تغییر active_generation_id؛ generation قبلی یا جدید باید به‌طور قطعی فعال باشد.
- Schema: اختلاف نسخه DB و meta باید safe maintenance ایجاد کند؛ localStorage دستکاری‌شده نباید migration را دور بزند.
- Audit: آرشیو چندبخشی و verify زنجیره از checkpoint تا رکوردهای جدید.
- Retention: اثبات عدم حذف marker قبل از watermark/checkpoint و امکان rebuild Summary از ledger.
- Bootstrap: UI اصلی قبل از migration/recovery/consistency gate mount نشود.
- PWA: عدم registration در فازهای ۱ تا ۱۵ و فعال‌سازی کنترل‌شده در فاز ۱۶.

## ۳۷.۱۴ معیار شروع و تحویل فازها

- هر فاز باید کد، تست خودکار، مستندات API، migration و شواهد CI مربوط به معیار خروج خود را داشته باشد.
- ایجاد فایل یا کامپایل موفق به معنی تکمیل فاز نیست.
- فازهای ۱ و ۲ تا زمانی که تست‌های پول، tenant isolation، Saga recovery، multi-tab، restore و bootstrap بخش ۳۷ پاس نشده‌اند، مجوز ورود به ثبت عملیات مالی واقعی ندارند.
- داده آزمایشی و محیط توسعه باید از داده واقعی tenant جدا باشد؛ تست destructive فقط روی fixture/database آزمایشی اجرا می‌شود.
- هر تغییر در تصمیم‌های این بخش باید ابتدا در ADR ثبت و سپس نسخه سند و تست‌ها هم‌زمان به‌روزرسانی شوند.

---

# ضمیمه B — تصمیم‌های اجرایی لازم‌الاجرا

1. ورودی پول بدون واحد صریح پذیرفته نمی‌شود؛ IRR ذخیره‌سازی و IRT واحد display/input با ضریب ۱۰ است.
2. Saga recovery از ماتریس تصمیم استفاده می‌کند؛ وضعیت مبهم به manual review می‌رود.
3. زنجیره EventBus حداکثر پنج سطح دارد و handler خطای شکست‌خورده خطای جدید تولید نمی‌کند.
4. claimهای IndexedDB با `add` و unique constraint انجام می‌شوند؛ `put` ابزار claim نیست.
5. Restore با generation staging در همان DB و تغییر pointer در تراکنش کوتاه metadata فعال می‌شود؛ database rename/swap وجود ندارد.
6. schema version در IndexedDB منبع حقیقت است؛ localStorage فقط hint است.
7. آرشیو Audit با checkpoint پیوسته و قابل اعتبارسنجی است.
8. Retention رویدادها تابع watermark/checkpoint و replay horizon است، نه TTL دلخواه.
9. `emitAsync` نتیجه allSettled را resolve می‌کند.
10. `app.js` در ریشه Composition Root است.
11. Service Worker تا فاز ۱۶ register نمی‌شود.
12. Bootstrap شامل migration و recovery پیش از UI عملیاتی است.

# پایان سند — نسخه 4.3.2
