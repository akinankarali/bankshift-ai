import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { State, Role, roles } from "@/domain/model";
import { initialState } from "@/domain/engine";
import { storage, StorageError } from "./persistence";

type Session = { id: string; role: Role };
export async function save(state: State, expected: string | null) {
  await storage().compareAndSet(state.id, expected, JSON.stringify(state));
}
export async function read(
  id: string,
): Promise<{ state: State; serialized: string }> {
  const serialized = await storage().get(id);
  if (serialized === null) throw new Error("Session required");
  return { state: JSON.parse(serialized) as State, serialized };
}
export async function session(): Promise<Session> {
  const jar = await cookies();
  const token = jar.get("bankshift")?.value;
  if (!token || !/^[a-f0-9-]{36}$/.test(token))
    throw new Error("Session required");
  const raw = await storage().get(token);
  if (!raw) throw new Error("Session required");
  const value = JSON.parse(raw) as Session;
  if (!/^[a-f0-9-]{36}$/.test(value.id) || !roles.includes(value.role))
    throw new Error("Session required");
  return value;
}
export async function openSession(role: Role) {
  const jar = await cookies();
  let existing: Session | undefined;
  try {
    existing = await session();
  } catch (error) {
    // An unavailable store must not be mistaken for a new visitor.
    if (!(error instanceof Error) || error.message !== "Session required")
      throw error;
  }
  const id = existing?.id ?? randomUUID();
  if (!existing) await save(initialState(id), null);
  const token = existing ? jar.get("bankshift")!.value : randomUUID();
  await storage().set(token, JSON.stringify({ id, role }));
  jar.set("bankshift", token, {
    httpOnly: true,
    sameSite: "strict",
    secure: !!process.env.VERCEL || process.env.COOKIE_SECURE === "true",
    path: "/",
  });
  return { id, role };
}
export function originGuard(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    const parsed = new URL(origin);
    const host = request.headers.get("host") ?? new URL(request.url).host;
    if (parsed.host !== host || !["http:", "https:"].includes(parsed.protocol))
      throw new Error("Forbidden origin");
  }
}
export function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : "Request failed";
  return Response.json(
    { error: message },
    {
      status:
        error instanceof StorageError
          ? error.status
          : message.includes("Forbidden")
            ? 403
            : message === "Session required"
              ? 401
              : 400,
    },
  );
}
