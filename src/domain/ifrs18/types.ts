export type Ifrs18Category =
  | "Operating"
  | "Investing"
  | "Financing"
  | "Income taxes"
  | "Discontinued operations"
  | "Subtotal"
  | "Unchanged / Outside P&L";

export type DecisionStatus =
  | "Mandatory requirement"
  | "Permitted accounting policy choice"
  | "Professional judgement required"
  | "Fact-dependent classification"
  | "Illustrative assumption"
  | "AI recommendation pending review"
  | "Insufficient evidence"
  | "Approved illustrative treatment"
  | "Rejected treatment"
  | "Not applicable";

export type ChangeType =
  | "New category / subtotal"
  | "Reclassified"
  | "Disaggregated"
  | "Renamed / aligned"
  | "Disclosure impact"
  | "Unchanged"
  | "Judgement pending";

export type WarningCode =
  | "Accounting Judgement Required"
  | "Alternative Treatment Available"
  | "Insufficient Source Data"
  | "AI Recommendation — Not Approved"
  | "Historical Illustration";

export type IfrsRule = {
  ruleId: string;
  standard: string;
  paragraph: string;
  officialUrl: string;
  kind:
    | "Authoritative requirement"
    | "Application guidance"
    | "Consequential amendment"
    | "EU endorsement"
    | "Demo assumption";
  summary: string;
  conditions: string;
  exceptions: string;
  effectiveDate: string;
  verificationStatus: "Verified" | "Assessed for applicability";
  version: string;
  lastVerified: string;
};

export type SourceLineItem = {
  id: string;
  statement:
    | "Statement of profit or loss"
    | "Statement of comprehensive income"
    | "Statement of financial position"
    | "Statement of cash flows";
  label: string;
  amount2025: number;
  amount2024: number;
  amount2023?: number;
  unit: "EUR million";
  page: number;
  noteRef: string;
  disclosures: string;
  extractionStatus: "Verified against ING Bank N.V. Annual Report 2025";
  isSubtotal?: boolean;
};

export type AlternativeTreatment = {
  title: string;
  targetCategory: Ifrs18Category;
  eligibilityConditions: string;
  kind:
    | "Permitted accounting policy choice"
    | "Different factual assessment"
    | "Invalid accounting treatment";
  whyNotSelected: string;
  evidenceRequired: string;
  financialEffect: string;
};

export type Ifrs18LineExplanation = {
  lineId: string;
  originalStatement: string;
  originalLabel: string;
  originalAmount2025: number;
  originalPresentation: string;
  sourcePage: number;
  sourceNote: string;
  targetStatement: string;
  proposedLabel: string;
  proposedCategory: Ifrs18Category;
  proposedAmount2025: number;
  subtotalBucket: string;
  relatedDisclosures: string[];
  whatChanged: string;
  whyChanged: string;
  ruleIds: string[];
  alternatives: AlternativeTreatment[];
  decisionStatus: DecisionStatus;
  warnings: { code: WarningCode; detail: string }[];
  financialImpact: {
    operatingProfit: string;
    otherSubtotals: string;
    resultBeforeTax: string;
    netResult: string;
    cashFlow: string;
    disclosures: string;
    controls: string;
  };
  technicalImplementation: {
    sourceRecord: string;
    targetField: string;
    mappingRuleId: string;
    ruleVersion: string;
    transformationLogic: string;
    sqlExample: string;
    validationRule: string;
    evidenceDependencies: string[];
  };
  changeType: ChangeType;
  isMaterialChange: boolean;
  isAiProposal?: boolean;
};

export type Ifrs18Assumptions = {
  /** Factual assessment: providing financing to customers is a specified main business activity. */
  financingMainBusiness: boolean;
  /** Fact-dependent judgement for Investment income (EUR 129m) & liquidity securities. */
  investingMainBusiness: "unresolved" | "treasury-operating" | "investing";
  /** Permitted accounting policy choice under IFRS 18.65(a)(ii) for non-customer-financing debt/subordinated liabilities. */
  nonCustomerFundingPolicy: "all-operating" | "subordinated-in-financing";
  /** Disaggregation and Financing presentation of lease interest (EUR -27m, Note 21). */
  leaseInterestTreatment: "financing-disaggregated" | "aggregated-in-other-interest";
  /** Injected educational errors to test control detection (never marked valid). */
  injectedFaults: Ifrs18Fault[];
};

export type Ifrs18Fault =
  | "generic-corporate-template"
  | "inapplicable-subtotal"
  | "equity-method-in-operating"
  | "unverified-ai-mpm";

export type MpmAssessment = {
  id: string;
  name: string;
  reportedValue: string;
  sourcePage: number;
  qualifiesAsMpm: boolean;
  classification:
    | "Qualifying MPM candidate"
    | "Not an MPM (financial ratio)"
    | "Not an MPM (balance-sheet metric)"
    | "Requires management communication check";
  comparableIfrsSubtotal: string;
  reconciliationSummary: string;
  taxAndNciStatus: string;
  rationale: string;
  warnings: string[];
};

export type CashFlowBridgeItem = {
  id: string;
  label: string;
  ias1Amount2025: number;
  ifrs18Amount2025: number;
  changeNote: string;
  ruleRef: string;
};

export type Ifrs18ControlOutcome = {
  id: string;
  name: string;
  mechanism: "Deterministic rule" | "AI evidence review" | "Human judgement gate";
  status: "Passed" | "Failed" | "Review required";
  evidence: string;
};

export type Ifrs18Snapshot = {
  id: string;
  at: string;
  actor: string;
  assumptions: Ifrs18Assumptions;
  operatingProfit2025: number | null;
  profitBeforeFinancingAndTax2025: number | null;
  investingResult2025: number;
  financingResult2025: number;
  resultBeforeTax2025: number;
  netResult2025: number;
  presentsProfitBeforeFinancingAndTax: boolean;
  reconciliation: {
    originalTotalIncome: number;
    originalTotalExpenses: number;
    originalResultBeforeTax: number;
    originalNetResult: number;
    transformedResultBeforeTax: number;
    transformedNetResult: number;
    roundingVarianceExplained: number;
    unexplainedDifference: number;
    passed: boolean;
    summary: string;
  };
  transformedLines: Ifrs18LineExplanation[];
  mpms: MpmAssessment[];
  cashFlowBridge: CashFlowBridgeItem[];
  controlOutcomes: Ifrs18ControlOutcome[];
  unresolvedItems: string[];
  approvalStatus:
    | "Illustrative draft — unresolved judgements"
    | "Ready for accounting review"
    | "Submitted for Controller review"
    | "Illustrative Treatment Approved"
    | "Correction requested";
  review?: { actor: string; note: string; at: string };
};

export type Ifrs18State = {
  assumptions: Ifrs18Assumptions;
  latestRun?: Ifrs18Snapshot;
  history: { at: string; actor: string; action: string; detail: string }[];
};
