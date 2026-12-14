import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  existsSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { State, Role } from "@/domain/model";
import { initialState } from "@/domain/engine";
// Runtime state must not be traced into or bundled with deployment artifacts.
const dir = resolve(/* turbopackIgnore: true */ process.env.BANKSHIFT_DATA_DIR || "./data");
type Session = { id: string; role: Role };
function path(id: string) {
  if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error("Invalid session");
  mkdirSync(dir, { recursive: true });
  return join(dir, `${id}.json`);
}
export function save(state: State) {
  const p = path(state.id);
  writeFileSync(`${p}.tmp`, JSON.stringify(state));
  renameSync(`${p}.tmp`, p);
}
export function read(id: string): State {
  return JSON.parse(readFileSync(path(id), "utf8"));
}
export async function session(): Promise<Session> {
  const jar = await cookies();
  const token = jar.get("bankshift")?.value;
  if (!token || !/^[a-f0-9-]{36}$/.test(token) || !existsSync(path(token)))
    throw new Error("Session required");
  return JSON.parse(readFileSync(path(token), "utf8")) as Session;
}
export async function openSession(role: Role) {
  const jar = await cookies();
  let existing: Session | undefined;
  try {
    existing = await session();
  } catch {}
  const sessionId = jar.get("bankshift")?.value;
  const id = existing?.id ?? randomUUID();
  if (!existing) save(initialState(id));
  const token = existing ? sessionId! : randomUUID();
  writeFileSync(path(token), JSON.stringify({ id, role }));
  jar.set("bankshift", token, {
    httpOnly: true,
    sameSite: "strict",
    secure:
      process.env.NODE_ENV === "production" &&
      process.env.COOKIE_SECURE === "true",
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
      status: message.includes("Forbidden")
        ? 403
        : message === "Session required"
          ? 401
          : 400,
    },
  );
}
