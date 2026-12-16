# Scheduling storage
The [existing SQL](supabase/migrations/) remains authoritative. No schema change in this increment.

| academy_records ticket field | Meaning |
|---|---|
| mode | Schedule request |
| ref | Session ID |
| author | Requester account |
| period | Session start at submission |
| start, end | Proposed interval |
| body | Reason up to 500 characters |
| status | New → Approved or Declined |

The domain validates the reference and checks for an open ticket by session and requester. Approval rechecks membership, original start, duration and conflicts. A stale proposal can be declined.
