import { session, read, errorResponse } from "@/server/store";
import { scenarioEntries, adjustment, definition } from "@/domain/data";
import { compare, verifyAudit } from "@/domain/engine";
import {
  IFRS18_RULES_REGISTRY,
  ING_2025_OTHER_STATEMENTS,
  ING_2025_PL_LINES,
  ING_BANK_2025_META,
  MANDATORY_DISCLOSURES,
} from "@/domain/ifrs18/data";
import {
  compareIfrs18Approaches,
  ensureIfrs18State,
} from "@/domain/ifrs18/engine";

export async function GET() {
  try {
    const s = await session();
    const { state } = await read(s.id);
    const ifrs18 = ensureIfrs18State(state.ifrs18);
    state.ifrs18 = ifrs18;
    state.governanceNotes = state.governanceNotes ?? [];
    const rows = scenarioEntries(
      state.seed,
      state.faults.includes("duplicate"),
    );
    return Response.json({
      state,
      role: s.role,
      rows: rows.slice(0, 40),
      recordCount: rows.length,
      adjustment,
      definition,
      comparison: compare(state),
      auditValid: verifyAudit(state.events),
      ifrs18Meta: ING_BANK_2025_META,
      ifrs18Disclosures: MANDATORY_DISCLOSURES,
      ifrs18Rules: IFRS18_RULES_REGISTRY,
      ifrs18SourceLines: ING_2025_PL_LINES,
      ifrs18OtherStatements: ING_2025_OTHER_STATEMENTS,
      ifrs18Benchmark: compareIfrs18Approaches(ifrs18.assumptions),
    });
  } catch (e) {
    return errorResponse(e);
  }
}
