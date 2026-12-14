import { it, expect } from "vitest";
import { initialState, execute, remediate } from "../src/domain/engine";
import { pendingChanges, repairsFor } from "../src/domain/simulation";
it("authorizes repair ownership and rejects invalid decisions", () => {
  const s = initialState("decisions");
  expect(() => remediate(s, "Financial Reporter", "unit", "1000")).toThrow(
    "Forbidden",
  );
  expect(() => remediate(s, "Auditor", "missing-evidence", "apply")).toThrow(
    "Forbidden",
  );
  expect(() => remediate(s, "Technology & Data", "unit", "10")).toThrow(
    "Invalid",
  );
  remediate(s, "Technology & Data", "unit", "1000");
  expect(repairsFor(s).unitMultiplier).toBe(1000);
  remediate(s, "Financial Reporter", "unsupported-claim", "apply");
  expect(repairsFor(s).groundCommentary).toBe(true);
  remediate(s, "Technology & Data", "unit", "reset");
  expect(repairsFor(s).unitMultiplier).toBeNull();
});
it("detects unexecuted corrective decisions and supports historical state", () => {
  const s = initialState("legacy");
  delete s.repairs;
  s.runs.push(execute(s, "Financial Reporter"));
  expect(pendingChanges(s)).toBe(false);
  remediate(s, "Technology & Data", "unit", "1000");
  expect(pendingChanges(s)).toBe(true);
  s.runs.push(execute(s, "Financial Reporter"));
  expect(pendingChanges(s)).toBe(false);
  expect(s.runs[0].actualCents).toBe(125005000);
  expect(s.runs[1].actualCents).toBe(130000000);
});
