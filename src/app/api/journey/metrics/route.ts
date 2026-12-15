import { session, read, errorResponse } from "@/server/store";
import { journeyMetric } from "@/domain/journey/engine";
export async function GET() {
  try {
    const s = await session();
    const j = (await read(s.id)).state.journey;
    if (!j)
      return Response.json(
        { error: "Start the journey first" },
        { status: 409 },
      );
    return Response.json(journeyMetric(j));
  } catch (e) {
    return errorResponse(e);
  }
}
