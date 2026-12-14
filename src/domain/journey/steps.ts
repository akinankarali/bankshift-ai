export const journeySteps = [
  {
    title: "Understand the current process",
    problem:
      "Meridian’s finance team collects files, copies figures into Excel, and circulates reports for review.",
    why: "A bank needs a process and ownership problem before it needs an AI model.",
    action: "Record the starting problem",
    implementation:
      "Inventory the close calendar, handoffs, source owners and evidence requirements before choosing technology.",
  },
  {
    title: "Collect the source pack",
    problem:
      "The ledger, adjustment workbook and budget use different conventions and units.",
    why: "Automation cannot make an untraceable source authoritative.",
    action: "Collect the three sources",
    implementation:
      "Use controlled connectors or scheduled extracts with source IDs, owners and versions. These are simulated local sources.",
  },
  {
    title: "Prepare the manual worksheet",
    problem:
      "You must translate the spreadsheet adjustment into EUR before adding it to ledger income.",
    why: "Manual reporting depends on someone noticing units and preserving evidence.",
    action: "Calculate my manual report",
    implementation:
      "Preserve existing spreadsheet templates while documenting manual transformations and control responsibilities.",
  },
  {
    title: "Inspect the manual close",
    problem:
      "A copied figure can look plausible while its unit or source reference is wrong.",
    why: "Measure the existing process before changing it. A correct number alone does not demonstrate reliable lineage.",
    action: "Accept the baseline findings",
    implementation:
      "Reconcile source totals and document manual exceptions; retain this baseline for matched comparisons.",
  },
  {
    title: "Standardize the data",
    problem:
      "The source adjustment is expressed in EUR thousands; the reporting model uses integer cents.",
    why: "One approved normalization rule should replace repeated manual conversions.",
    action: "Execute normalization",
    implementation:
      "Implement a versioned ETL rule, retain raw records, and reconcile processed totals to approved sources.",
  },
  {
    title: "Approve the financial definition",
    problem:
      "A shared metric needs an agreed grain, sign convention, currency and owner.",
    why: "Excel, APIs and AI must use the same financial definition.",
    action: "Publish the scenario metric",
    implementation:
      "Create a governed semantic layer over the existing data platform. No replacement warehouse is assumed.",
  },
  {
    title: "Refresh connected reporting",
    problem: "Copy-and-paste must be replaced with a controlled data refresh.",
    why: "One governed metric can serve Excel and a web reporting application.",
    action: "Refresh from the metric API",
    implementation:
      "The web refresh calls a real local HTTP endpoint. Desktop Power Query needs compatible authentication; the downloadable XLSX is a static export.",
  },
  {
    title: "Add grounded AI assistance",
    problem:
      "Commentary is useful only when it is grounded in the approved numbers and sources.",
    why: "AI assists explanation; it does not become the calculation engine.",
    action: "Execute tools & draft commentary",
    implementation:
      "Use allowlisted read-only financial tools, evidence validation and review. This milestone uses a deterministic scripted provider, not a live language model.",
  },
  {
    title: "Choose the control architecture",
    problem:
      "Different risks require different controls, owners and activation policies.",
    why: "More automation is not automatically safer or cheaper.",
    action: "Test this control proposal",
    implementation:
      "Evaluate optional proposals in a sandbox. Financial reconciliation, source evidence and independent approval remain mandatory gates.",
  },
  {
    title: "Test failure and recovery",
    problem:
      "A duplicate source row and an unsupported explanation can corrupt the same reporting workflow.",
    why: "A control strategy must be tested against failures, including faults it misses.",
    action: "Execute the fault test",
    implementation:
      "Retain the corrupted raw source; quarantine duplicates and correct commentary through documented decisions, then rerun.",
  },
  {
    title: "Obtain independent review",
    problem: "The person preparing the report cannot approve their own work.",
    why: "Financial accountability must remain explicit after automation.",
    action: "Request simulated Controller review",
    implementation:
      "In a real bank, a separately authenticated Controller performs this review. Here a labeled simulated colleague invokes the same approval policy and records its own audit actor.",
  },
  {
    title: "Compare value and evidence",
    problem:
      "Transformation value must consider data quality, workload, controls and implementation costs.",
    why: "Software milliseconds are not the duration of a bank’s monthly close.",
    action: "Complete & save the comparison",
    implementation:
      "Validate modeled assumptions against actual operating data during a pilot; retain reconciled parallel runs and evidence before rollout.",
  },
] as const;
