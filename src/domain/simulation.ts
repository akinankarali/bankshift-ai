import {
  defaultRepairs,
  type State,
  type Run,
  type Repairs,
  type Fault,
  type Role,
} from "./model";
export const faultLabels: Record<Fault, string> = {
  unit: "Incorrect unit conversion",
  duplicate: "Duplicate ledger transaction",
  "missing-evidence": "Missing adjustment evidence",
  "unsupported-claim": "Unsupported AI explanation",
};
export const repairOwners: Record<Fault, Role> = {
  unit: "Technology & Data",
  duplicate: "Technology & Data",
  "missing-evidence": "Financial Reporter",
  "unsupported-claim": "Financial Reporter",
};
export function repairsFor(value: { repairs?: Repairs }): Repairs {
  return { ...defaultRepairs(), ...value.repairs };
}
export function sameInputs(
  a: {
    seed?: number;
    faults: Fault[];
    repairs?: Repairs;
    controls: State["controls"];
  },
  b: {
    seed?: number;
    faults: Fault[];
    repairs?: Repairs;
    controls: State["controls"];
  },
) {
  const key = (x: typeof a) =>
    JSON.stringify({
      seed: x.seed ?? 42,
      faults: [...x.faults].sort(),
      repairs: repairsFor(x),
      controls: x.controls,
    });
  return key(a) === key(b);
}
export function pendingChanges(state: State) {
  const run = state.runs.at(-1);
  return !!run && !sameInputs(state, run);
}
export function remainingFaults(run: Run) {
  return run.remainingFaults ?? run.faults;
}
