export interface CommentaryProvider {
  id: string;
  generate(
    actualCents: number,
    varianceCents: number,
    unsupported: boolean,
  ): { text: string; evidence: string[] };
  review(text: string): boolean;
}
export const offlineProvider: CommentaryProvider = {
  id: "offline-deterministic-v1",
  generate(actual, variance, unsupported) {
    return {
      text: `Interest income is EUR ${(actual / 100).toFixed(2)}, EUR ${(variance / 100).toFixed(2)} above budget.${unsupported ? " The increase was caused by lending growth." : " The available evidence does not establish a business cause."}`,
      evidence: ["GL-NOV-2026", "ADJ-001", "BUDGET-001"],
    };
  },
  review(text) {
    return !text.includes("caused by lending growth");
  },
};
