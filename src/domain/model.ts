import type { Journey } from "./journey/types";
import type { FinancialToolCall } from "./financial-tools";
import type { Ifrs18State } from "./ifrs18/types";

export const roles = [
  "Financial Reporter",
  "Financial Controller",
  "Chief Financial Officer",
  "Auditor",
  "Risk & Compliance",
  "Technology & Data",
] as const;
export type Role = (typeof roles)[number];
export const faults = [
  "unit",
  "duplicate",
  "missing-evidence",
  "unsupported-claim",
] as const;
export type Fault = (typeof faults)[number];
export type Entry = {
  id: string;
  journal: string;
  account: string;
  amountCents: number;
  currency: "EUR";
  period: string;
  entity: string;
  source: string;
};
export type Control = {
  id: string;
  name: string;
  stage: string;
  mechanism: "Rule" | "AI review" | "Human";
  strategy: "Every run" | "Materiality";
  thresholdCents: number;
  enabled: boolean;
  mandatory: boolean;
  minutes: number;
  version: number;
};
export type Outcome = {
  id: string;
  name: string;
  status: "Passed" | "Failed" | "Skipped" | "Pending";
  evidence: string;
  detected: Fault[];
};
export type Run = {
  seed?: number;
  repairs?: Repairs;
  execution?: ExecutionSnapshot;
  resolvedFaults?: Fault[];
  remainingFaults?: Fault[];
  id: string;
  at: string;
  maker: string;
  faults: Fault[];
  actualCents: number;
  budgetCents: number;
  varianceCents: number;
  variancePct: number;
  differenceCents: number;
  outcomes: Outcome[];
  commentary: string;
  draft: string;
  trace: {
    provider: string;
    promptVersion: string;
    tools: string[];
    calls?: FinancialToolCall[];
    evidence: string[];
    tokens: null;
    costEUR: number;
  };
  status:
    "Blocked" | "Ready for review" | "Submitted" | "Approved" | "Rejected";
  review?: { actor: string; note: string; at: string };
  benchmark: {
    elapsedMs: number;
    humanMinutes: number;
    modeledCostEUR: number;
    detected: number;
    missed: number;
    falseAlarms: number;
  };
  controls: Control[];
};
export type Audit = {
  id: number;
  at: string;
  actor: string;
  action: string;
  detail: string;
  previousHash: string;
  hash: string;
};
export type GovernanceNote = {
  id: string;
  at: string;
  actor: Role;
  scope: "Monthly Close" | "IFRS 18 Transition" | "AI & Control Governance";
  category:
    "Executive Directive" | "Risk Challenge" | "Independent Audit Observation";
  summary: string;
  recommendation: string;
};

export type State = {
  journey?: Journey;
  repairs?: Repairs;
  ifrs18?: Ifrs18State;
  governanceNotes?: GovernanceNote[];
  id: string;
  seed: number;
  revision: number;
  faults: Fault[];
  controls: Control[];
  runs: Run[];
  events: Audit[];
};
export const defaultControls = (): Control[] => [
  {
    id: "units",
    name: "Unit normalization reconciliation",
    stage: "Transformation",
    mechanism: "Rule",
    strategy: "Every run",
    thresholdCents: 0,
    enabled: true,
    mandatory: false,
    minutes: 0,
    version: 1,
  },
  {
    id: "duplicates",
    name: "Unique source record check",
    stage: "Ingestion",
    mechanism: "Rule",
    strategy: "Every run",
    thresholdCents: 0,
    enabled: true,
    mandatory: false,
    minutes: 0,
    version: 1,
  },
  {
    id: "evidence",
    name: "Source evidence completeness",
    stage: "Reconciliation",
    mechanism: "Rule",
    strategy: "Every run",
    thresholdCents: 0,
    enabled: true,
    mandatory: true,
    minutes: 0,
    version: 1,
  },
  {
    id: "claims",
    name: "Evidence-grounded commentary review",
    stage: "AI analysis",
    mechanism: "AI review",
    strategy: "Every run",
    thresholdCents: 0,
    enabled: true,
    mandatory: false,
    minutes: 0,
    version: 1,
  },
  {
    id: "approval",
    name: "Independent maker–checker approval",
    stage: "Approval",
    mechanism: "Human",
    strategy: "Every run",
    thresholdCents: 0,
    enabled: true,
    mandatory: true,
    minutes: 12,
    version: 1,
  },
];

export type Repairs = {
  unitMultiplier: 1 | 1000 | null;
  deduplicate: boolean;
  restoreEvidence: boolean;
  groundCommentary: boolean;
};
export const defaultRepairs = (): Repairs => ({
  unitMultiplier: null,
  deduplicate: false,
  restoreEvidence: false,
  groundCommentary: false,
});
export type ExecutionSnapshot = {
  sourceRecordCount: number;
  processedRecordCount: number;
  sourceLedgerCents: number;
  ledgerCents: number;
  quarantinedIds: string[];
  duplicateIds: string[];
  adjustment: {
    amount: number;
    unit: string;
    multiplier: number;
    normalizedCents: number;
    sourceRef: string | null;
  };
  originalDraft: string;
  stages: {
    name: string;
    status: "Completed" | "Attention" | "Waiting";
    detail: string;
  }[];
};
