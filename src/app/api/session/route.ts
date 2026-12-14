import { z } from "zod";
import { roles } from "@/domain/model";
import { openSession, originGuard, errorResponse } from "@/server/store";
export async function POST(request: Request) {
  try {
    originGuard(request);
    const { role } = z
      .object({ role: z.enum(roles) })
      .parse(await request.json());
    return Response.json(await openSession(role));
  } catch (e) {
    return errorResponse(e);
  }
}
