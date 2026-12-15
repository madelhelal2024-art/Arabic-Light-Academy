# Simplified academy website and secure LMS entry

Public navigation: Home, About, Courses, Pricing, Blog, Bookstore, language toggle, one Login button. Contact and placement are linked by the main CTA and footer. Teaching studio and dashboard links are not advertised in the public menu.

Landing sequence: hero, about, courses, learning hours, three enrollment steps, placement CTA. Arabic and English are supported.

## Placement request
Preview shows name, email, country, IANA time zone, preferred day period, and course. No personal data is collected or transmitted in the static preview. Production requires a validated server endpoint, anti-abuse limits, guardian/consent review for minors, restricted admin access and retention/deletion rules. Academy staff review each request, contact the learner/guardian and arrange placement; the visitor does not choose their own level. Proposed admin states: new, contacted, assessment scheduled, assessed, enrolled, closed.

## Unified authentication
One email entry for all account roles; do not ask users to choose a dashboard. Production flow: verify the registered email using the configured authentication provider (for example email magic link or OTP), establish a verified session, read role from a server-controlled account record, then redirect student to /lms/student/, teacher to /lms/teacher/, admin to /lms/admin/. Unknown/inactive accounts are denied without leaking role or account existence. Server authorization and database row-level security must protect every dashboard and operation. Never infer role from email text or trust a client-supplied role. Direct dashboard routes are still mock interfaces in this static preview, not authenticated production routes. No actual authentication or lead delivery has been wired.

No changes to bookstore or studio functionality. Official logo is still pending; current text wordmark remains. Existing pricing figures remain draft references, not verified tariffs.
