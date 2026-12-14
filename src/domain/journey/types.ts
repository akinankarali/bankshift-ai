import type { Run, Audit } from "../model";
export type Journey = {
  id: string;
  version: number;
  step: number;
  startedAt: string;
  enteredAt: string;
  completedAt?: string;
  bottleneck?: string;
  sources?: {
    seed: number;
    rows: number;
    ledgerCents: number;
    adjustmentAmount: number;
    adjustmentUnit: string;
    budgetCents: number;
  };
  manual?: {
    enteredAdjustmentCents: number;
    actualCents: number;
    varianceCents: number;
    elapsedMs: number;
    calculationMs: number;
  };
  modern?: Run;
  assisted?: Run;
  faultRun?: Run;
  finalRun?: Run;
  strategy?: "Rule-based" | "AI-heavy" | "Hybrid";
  definitionVersion?: string;
  metricReadRunId?: string;
  attempts: {
    step: number;
    at: string;
    input: Record<string, unknown>;
    result: string;
  }[];
  receipts: { step: number; title: string; at: string; detail: string }[];
  events: Audit[];
  lastResult?: { ok: boolean; title: string; detail: string };
  comparison?: {
    hourlyRate: number;
    implementationEUR: number;
    recurringEUR: number;
    traditionalMinutes: number;
    modernMinutes: number;
    assistedMinutes: number;
    monthlyLaborSavingEUR: number;
    monthlyNetSavingEUR: number;
    paybackMonths: number | null;
  };
};
