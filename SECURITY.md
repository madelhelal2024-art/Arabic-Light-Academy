# Access controls
Preserve roster filtering, RPC restrictions and RLS in the existing migrations. Use isolated preview accounts and server-only credentials. Never put real learners in fixtures. A caller must be active on the course to request a move. Only administrators can review. Generic status updates cannot decide schedule tickets.

Before rollout test concurrent approvals, expired sessions, revoked roster access and forged references in an isolated hosted database. Check teacher direct rescheduling permissions against academy policy. No new paid services or production migrations.

# Courses and exams · 17 December 2026
- Grading, time limits, opening dates and due dates run on the server. Keys stay in `quiz-key` records, which learners never receive from the API and RLS does not expose to them.
- Only admins build courses, enroll students in bulk, reassign teachers and link a new account to a course. The course is checked before the account is created, so a refused link does not leave an unused sign-in.
- Known gap: hidden units, and quizzes that have not opened yet, are enforced in the server view. RLS still lets an enrolled learner read any non-draft lesson or quiz of the course by querying the database directly. Learners have no direct database access in this app today. Closing the gap needs a migration, so it is left for review.
- `attempt` records fall outside the RLS read policy for non-admins, which is the safe default.
