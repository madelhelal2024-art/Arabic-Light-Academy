# P0 foundation — implementation notes
Status: draft branch, NOT deployed or applied to a database. SQL is a reviewed-design starting point, not a completed migration. Only read policies for the first slice exist; all client writes are denied. Session join links, attendance and storage are intentionally not exposed until purpose-built authorization is implemented. The role endpoint is not yet wired into the sign-in UI. Actual identity, invitations, TOTP MFA enrollment/challenge, session revocation and secure route guards are required before release.

## M0 screen register
| ID | Role | Screen | Reference | Implementation route | Approval |
|---|---|---|---|---|---|
| ST-01 | Student | Dashboard | Initial view noted in PRD; authorized screenshot not available here | /lms/student/ | Pending |
| IN-01 | Instructor | Dashboard | Moderator layout only; no admin privileges | /lms/teacher/ | Pending |
| AD-01 | Admin | Dashboard | Initial view noted in PRD; screenshot pending | /lms/admin/ | Pending |
For all subsequent screens document reference path, viewport, actual state, actions, permitted screenshots, exceptions and owner approval. Use 1363×936, 768 and 390 widths. No visual-match claim until comparisons.

## M1 setup and acceptance
Provision a new isolated project only after approval; never use Fath-al-Rahman. Review extension availability, run SQL in isolated test DB, generate a formal migration after tests, run advisors. Use test accounts only. Configure server env SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY; never commit secret keys. Verify no anonymous access, disabled-user denial even with a previously issued token, admin aal1 denial and aal2 access, cross-group denial, student draft denial and direct link withdrawal. Verify session conflict, enrollment uniqueness, then implement transactional mutation endpoints with audit, notification idempotency, role/assignment validation, deadline/score limits, learner scoping, file scanning and signed links. Apply P1 only after explicit approval. No real learner data, payment, production or domain change.

References: https://supabase.com/docs/guides/database/postgres/row-level-security and https://supabase.com/docs/guides/auth/auth-mfa .
