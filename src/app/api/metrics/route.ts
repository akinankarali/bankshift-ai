import { session, read, errorResponse } from "@/server/store";
import { definition } from "@/domain/data";
export async function GET() {
  try {
    const s = await session();
    const run = (await read(s.id)).state.runs.at(-1);
    if (!run)
      return Response.json(
        { error: "Execute a scenario first" },
        { status: 409 },
      );
    return Response.json({
      definition,
      runId: run.id,
      status: run.status,
      actualEUR: run.actualCents / 100,
      budgetEUR: run.budgetCents / 100,
      varianceEUR: run.varianceCents / 100,
      variancePct: run.variancePct,
    });
  } catch (e) {
    return errorResponse(e);
  }
}
