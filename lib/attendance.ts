import type { Row } from "./domain";

// The classes a learner attended: the marks still here, and the total kept
// for those moved to the archive (a `tally` row). Archived marks loaded for
// history are already in that total.
export const classesAttended = (rows: Row[], learner: string) =>
  rows.filter((r) => r.kind === "attendance" && r.student === learner && r.status === "Present" && !r.archived).length +
  rows.filter((r) => r.kind === "tally" && r.ref === learner).reduce((n, r) => n + (r.present || 0), 0);
