import { z } from "zod";
import {
  session,
  read,
  save,
  originGuard,
  errorResponse,
} from "@/server/store";
import {
  startJourney,
  advanceJourney,
  rewindJourney,
} from "@/domain/journey/engine";
const schema = z.discriminatedUnion("operation", [
  z.object({ operation: z.literal("start"), restart: z.boolean().optional() }),
  z.object({
    operation: z.literal("rewind"),
    targetStep: z.number().int().min(1).max(12),
    version: z.number().int().positive(),
  }),
  z.object({
    operation: z.literal("advance"),
    step: z.number().int().min(1).max(12),
    version: z.number().int().positive(),
    choice: z.string().max(100).optional(),
    amountEUR: z.number().min(0).max(1000000).optional(),
    note: z.string().max(2000).optional(),
    metricRunId: z.string().uuid().optional(),
    checks: z
      .array(z.enum(["reconciliation", "evidence", "commentary"]))
      .max(3)
      .optional(),
    hourlyRate: z.number().min(0).max(1000000).optional(),
    implementationEUR: z.number().min(0).max(1000000).optional(),
    recurringEUR: z.number().min(0).max(1000000).optional(),
  }),
]);
export async function GET() {
  try {
    const s = await session();
    return Response.json({ journey: (await read(s.id)).state.journey ?? null });
  } catch (e) {
    return errorResponse(e);
  }
}
export async function POST(request: Request) {
  try {
    originGuard(request);
    const input = schema.parse(await request.json());
    const s = await session();
    const { state, serialized } = await read(s.id);
    // All demo roles may learn in this separate experiment. Operational permissions are unchanged.
    if (input.operation === "start") {
      if (state.journey && !input.restart)
        throw new Error(
          "A journey already exists. Resume it or explicitly start a new experiment.",
        );
      state.journey = startJourney();
    } else if (input.operation === "rewind") {
      if (!state.journey) throw new Error("Start a journey first");
      if (input.version !== state.journey.version)
        throw new Error("Journey changed. Refresh before continuing.");
      state.journey = rewindJourney(state.journey, input.targetStep);
    } else {
      if (!state.journey) throw new Error("Start a journey first");
      state.journey = advanceJourney(state.journey, input);
    }
    await save(state, serialized);
    return Response.json({ journey: state.journey });
  } catch (e) {
    return errorResponse(e);
  }
}
