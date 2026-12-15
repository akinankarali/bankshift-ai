import { z } from "zod";
import { session, read, originGuard, errorResponse } from "@/server/store";
import {
  answerIfrs18Question,
  ensureIfrs18State,
} from "@/domain/ifrs18/engine";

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
    return Response.json(answerIfrs18Question(question, snapshot));
  } catch (e) {
    return errorResponse(e);
  }
}
