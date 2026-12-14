import { performance } from "node:perf_hooks";
import { definition } from "./data";
import type { Role } from "./model";
export type FinancialToolCall = {
  name: string;
  input: Record<string, string>;
  output: Record<string, unknown>;
  durationMs: number;
  authorizedRole: Role;
};
export function executeFinancialTools(context: {
  actualCents: number;
  budgetCents: number;
  sourceRefs: string[];
  role: Role;
}): FinancialToolCall[] {
  const tools = [
    {
      name: "get_financial_metric",
      input: { metric: "interest-income" },
      execute: () => ({
        actualCents: context.actualCents,
        currency: "EUR",
        period: definition.period,
        definitionVersion: definition.version,
      }),
    },
    {
      name: "get_budget_variance",
      input: { metric: "interest-income" },
      execute: () => ({
        budgetCents: context.budgetCents,
        varianceCents: context.actualCents - context.budgetCents,
        variancePct:
          ((context.actualCents - context.budgetCents) / context.budgetCents) *
          100,
      }),
    },
    {
      name: "get_source_records",
      input: { metric: "interest-income" },
      execute: () => ({
        references: [...context.sourceRefs],
        adjustmentEvidenceAvailable: context.sourceRefs.includes("ADJ-001"),
      }),
    },
    {
      name: "get_financial_definition",
      input: { metric: "interest-income" },
      execute: () => ({ ...definition }),
    },
  ];
  // This fixed, read-only allowlist executes functions; it never exposes arbitrary SQL.
  if (
    ![
      "Financial Reporter",
      "Financial Controller",
      "Chief Financial Officer",
      "Auditor",
      "Risk & Compliance",
      "Technology & Data",
    ].includes(context.role)
  )
    throw new Error("Forbidden financial tool access");
  return tools.map((tool) => {
    const start = performance.now();
    const output = tool.execute();
    return {
      name: tool.name,
      input: tool.input,
      output,
      durationMs: performance.now() - start,
      authorizedRole: context.role,
    };
  });
}
