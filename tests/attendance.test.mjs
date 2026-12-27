import test from "node:test";
import assert from "node:assert/strict";
import { classesAttended } from "../lib/attendance.ts";

test("Classes attended count the archive's total once, for that learner only", () => {
  const mark = (student, status, archived) => ({ kind: "attendance", student, status, archived });
  const rows = [
    mark("a", "Present"),
    mark("a", "Absent"),
    mark("a", "Present", true),
    mark("b", "Present"),
    { kind: "tally", ref: "a", present: 4, marked: 6 },
    { kind: "tally", ref: "b", present: 9, marked: 9 },
  ];
  assert.equal(classesAttended(rows, "a"), 5);
  assert.equal(classesAttended(rows, "b"), 10);
  assert.equal(classesAttended(rows, "c"), 0);
});
