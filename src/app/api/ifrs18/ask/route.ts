import { z } from "zod";
import { session, read, originGuard, errorResponse } from "@/server/store";
import { ensureIfrs18State } from "@/domain/ifrs18/engine";
import { answerIfrs18QuestionWithGroundedAi } from "@/server/ifrs18-ai";

const schema = z.object({
  question: z.string().trim().min(3).max(500),
});

export async function POST(request: Request) {
  try {
    originGuard(request);
    const { question } = schema.parse(await request.json());
    const s = await session();
    const { state } = await read(s.id);
    const ifrs18 = ensureIfrs18State(state.ifrs18);
    const snapshot = ifrs18.latestRun!;
    return Response.json(
      await answerIfrs18QuestionWithGroundedAi(question, snapshot),
    );
  } catch (e) {
    return errorResponse(e);
  }
}
