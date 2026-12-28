# ساختار درختی پروژه deepseekcode

**نسخه ساختار:** MVP 1.0  
**معماری مبنا:** ARCHITECTURE.md نسخه 4.3.2

این درخت ساختار مقصد پروژه است. وجود مسیر در این سند به معنی پیاده‌سازی یا تست‌شدن فایل نیست؛ فایل‌ها در فاز مربوط ساخته می‌شوند.

```text
deepseekcode/
├── app.js                              # Composition Root
├── index.html                          # تنها HTML اصلی SPA
├── package.json
├── package-lock.json                   # توسط npm تولید می‌شود
├── vite.config.js
├── vitest.config.js
├── eslint.config.js
├── .prettierrc
├── .editorconfig
├── .gitignore
├── README.md
├── manifest.json                       # تعریف نصب PWA
├── sw.js                               # skeleton؛ تا فاز PWA register نمی‌شود
│
├── assets/
│   ├── css/
│   │   ├── base.css
│   │   ├── themes.css
│   │   ├── layout.css
│   │   ├── components.css
│   │   └── animations.css
│   ├── fonts/
│   ├── icons/
│   └── i18n/
│       ├── en.json
│       └── fa.json
│
├── core/
│   ├── container/container.js
│   ├── event_bus/
│   │   ├── event_bus.js
│   │   ├── events.js
│   │   ├── event_envelope.js
│   │   ├── outbox.js
│   │   └── inbox.js
│   ├── storage/
│   │   ├── storage.js
│   │   ├── schema.js
│   │   ├── key_codec.js
│   │   ├── snapshot.js
│   │   └── adapters/
│   │       ├── indexeddb.js
│   │       └── memory.js
│   ├── logger/logger.js
│   ├── error_handler/
│   │   ├── error_handler.js
│   │   └── codes.js
│   ├── i18n/
│   │   ├── i18n.js
│   │   └── fallback.js
│   ├── ui/
│   │   ├── router.js
│   │   ├── renderer.js
│   │   └── app_shell.js
│   ├── calculation/
│   │   ├── calculator.js
│   │   ├── rounding.js
│   │   └── currency_format.js
│   ├── transaction/
│   │   ├── coordinator.js
│   │   ├── saga_registry.js
│   │   ├── saga_journal.js
│   │   ├── saga_lock.js
│   │   └── saga_setup.js
│   ├── summary_core/
│   │   ├── summary_core.js
│   │   ├── summary_registry.js
│   │   ├── summary_builder.js
│   │   ├── summary_setup.js
│   │   └── processed_events.js
│   ├── schema_migration/
│   │   ├── schema_migration.js
│   │   └── migration_journal.js
│   ├── audit_log/
│   │   ├── audit_log.js
│   │   └── chain.js
│   ├── auto_backup/auto_backup.js
│   ├── cache/cache.js
│   ├── validator/validator.js
│   ├── data_validation/data_validation.js
│   ├── security/
│   │   ├── encryption.js
│   │   ├── hash.js
│   │   ├── password.js
│   │   └── key_manager.js
│   └── tenant_interface.js
│
├── modules/
│   ├── identity/
│   │   ├── index.js
│   │   ├── tenant/tenant_context.js
│   │   ├── settings/
│   │   │   ├── settings.js
│   │   │   └── theme.js
│   │   └── onboarding/onboarding.js
│   ├── data/
│   │   ├── index.js
│   │   ├── customers/
│   │   │   ├── customers.js
│   │   │   └── customers-ui.js
│   │   ├── products/
│   │   │   ├── products.js
│   │   │   └── products-ui.js
│   │   ├── customer_prices/
│   │   │   ├── customer_prices.js
│   │   │   └── customer_prices-ui.js
│   │   ├── raw_materials/
│   │   │   ├── raw_materials.js
│   │   │   └── raw_materials-ui.js
│   │   ├── units/
│   │   │   ├── units.js
│   │   │   └── units-ui.js
│   │   ├── currencies/
│   │   │   ├── currencies.js
│   │   │   └── currencies-ui.js
│   │   └── suppliers/
│   │       ├── suppliers.js
│   │       └── suppliers-ui.js
│   ├── operations/
│   │   ├── index.js
│   │   ├── invoices/
│   │   │   ├── invoices.js
│   │   │   └── invoices-ui.js
│   │   ├── purchases/
│   │   │   ├── purchases.js
│   │   │   └── purchases-ui.js
│   │   ├── payments/
│   │   │   ├── payments.js
│   │   │   └── payments-ui.js
│   │   ├── returns/
│   │   │   ├── returns.js
│   │   │   └── returns-ui.js
│   │   └── cheques/
│   │       ├── cheques.js
│   │       └── cheques-ui.js             # خارج از MVP
│   ├── finance/
│   │   ├── index.js
│   │   ├── expenses/
│   │   │   ├── expenses.js
│   │   │   └── expenses-ui.js
│   │   ├── tax/tax.js                    # خارج از MVP
│   │   └── discount/discount.js
│   ├── inventory/
│   │   ├── index.js
│   │   └── inventory/
│   │       ├── inventory.js
│   │       └── inventory-ui.js
│   ├── pos/
│   │   ├── index.js
│   │   ├── cash_register/
│   │   │   ├── cash_register.js
│   │   │   └── cash_register-ui.js
│   │   └── bank_accounts/
│   │       ├── bank_accounts.js
│   │       └── bank_accounts-ui.js
│   └── reports/
│       ├── index.js
│       ├── reporter/reporter.js
│       └── dashboard/dashboard.js
│
├── docs/
│   ├── ARCHITECTURE.md                  # نسخه 4.3.2
│   ├── MVP_1.0.md
│   ├── ROADMAP_MVP_1.0.md
│   ├── PROJECT_TREE.md
│   ├── DECISIONS.md
│   └── RULES.md
│
├── scripts/
│   ├── check_cycles.js
│   └── check_i18n.js
│
└── tests/
    ├── setup.js
    ├── unit/
    ├── integration/
    ├── migration/
    ├── architecture/
    │   ├── no_core_to_modules.test.js
    │   ├── no_core_to_plugins.test.js
    │   └── no_cycles.test.js
    └── fixtures/
```

## قواعد تفسیر درخت
1. `app.js` در ریشه و Composition Root است؛ بخشی از Core نیست.
2. Core نباید Modules یا Plugins را import کند.
3. هر Module ورودی `index.js` و تابع `register(container)` دارد.
4. فایل‌های خارج از MVP فقط برای توسعه آینده رزرو شده‌اند؛ وجودشان تعهد به پیاده‌سازی در نسخه 1.0 نیست.
5. `manifest.json` می‌تواند موجود باشد، اما Service Worker تا فاز PWA ثبت نمی‌شود.
6. هیچ فایل خالی صرفاً برای پرکردن درخت ساخته نمی‌شود؛ هر فایل باید مسئولیت روشن و تست یا قرارداد داشته باشد.
7. همه محاسبات مالی از قرارداد calculator عبور می‌کنند.
