# Arabic Light Academy

Independent EdTech platform: academy website, resources, LMS, bookstore and Arabic/Quran teaching studio.

## Foundation preview
Static, dependency-free browser prototype. No real student data, authentication, payment, Quran dataset or live collaboration is connected. Do not use for real learners until security and privacy reviews are complete.

Run locally: `python -m http.server 8000 --directory public`.

The production architecture target remains Next.js / TypeScript / Supabase, subject to review of existing LMS. All code in this public repository must be free of credentials, personal data and unlicensed assets. Official logo pending.

See `docs/roadmap.md` and `docs/security.md` for implementation gates.

V0.3 routes: `/`, `/store/`, `/studio/`, `/lms/`, `/lms/student/`, `/lms/teacher/`, `/lms/admin/`. See `docs/product-architecture.md` for product boundaries and pricing reference. Free sample reader and PDF only. No real login or payment.