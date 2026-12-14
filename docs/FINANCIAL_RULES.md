# Financial rules

All arithmetic uses integer cents; display formatting is separate. Baseline revenue ledger credits sum to -125,000,000 cents. The semantic metric reverses the sign. The approved adjustment is 50 × 1,000 × 100 = 5,000,000 cents.

- Correct actual = EUR 1,250,000 + EUR 50,000 = EUR 1,300,000.
- Budget = EUR 1,200,000.
- Absolute variance = EUR 100,000.
- Variance percent = 100,000 / 1,200,000 × 100 = 8.333333…%.
- Unit fault actual = EUR 1,250,050; shortfall = EUR 49,950. The scenario title refers to the original EUR 50,000 adjustment, not the exact error amount.

Each generated baseline journal balances. Seed changes distribution across journals but preserves total income. Duplicate injection changes aggregate income and is retained for detection. Missing-evidence injection removes the evidence reference, not the amount. Only the single approved source adjustment exists in this milestone; adjustment editing is not implemented.

Approval requires zero difference to scenario ground truth. This is a demonstration oracle, not a production substitute for independently sourced reconciliations. Versioned definition metadata is exported with the metric.
