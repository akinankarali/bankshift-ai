import { mkdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { join, resolve } from "node:path";
import { randomUUID } from "node:crypto";

export class StorageError extends Error {
  constructor(
    message: string,
    public readonly status = 503,
  ) {
    super(message);
  }
}
export interface Storage {
  get(id: string): Promise<string | null>;
  set(id: string, value: string): Promise<void>;
  compareAndSet(
    id: string,
    expected: string | null,
    value: string,
  ): Promise<void>;
}
const conflict = () =>
  new StorageError(
    "Another request changed this session. Reload the page and review the latest state before trying again.",
    409,
  );
function validateId(id: string) {
  if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error("Invalid session");
}

// Single-process local development only. Hosted instances use the shared Redis store.
export function fileStorage(directory: string): Storage {
  function path(id: string) {
    validateId(id);
    return join(directory, `${id}.json`);
  }
  function get(id: string) {
    try {
      return readFileSync(/* turbopackIgnore: true */ path(id), "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw new StorageError(
        "Local storage could not be read. Check BANKSHIFT_DATA_DIR permissions.",
      );
    }
  }
  function set(id: string, value: string) {
    try {
      const target = path(id);
      mkdirSync(directory, { recursive: true });
      const temporary = `${target}.${randomUUID()}.tmp`;
      writeFileSync(temporary, value);
      renameSync(temporary, target);
    } catch {
      throw new StorageError(
        "Local storage could not be written. Use a writable BANKSHIFT_DATA_DIR locally or configure Redis for hosting.",
      );
    }
  }
  return {
    async get(id) {
      return get(id);
    },
    async set(id, value) {
      set(id, value);
    },
    async compareAndSet(id, expected, value) {
      // No await between comparison and write in the single-process file adapter.
      if (get(id) !== expected) throw conflict();
      set(id, value);
    },
  };
}

// Compare and write execute atomically on Redis, across all function instances.
const compareScript = `
local current = redis.call('GET', KEYS[1])
if ARGV[1] == 'missing' then
  if current then return 0 end
else
  if current ~= ARGV[2] then return 0 end
end
redis.call('SET', KEYS[1], ARGV[3])
return 1
`;
export function redisStorage(
  url: string,
  token: string,
  prefix: string,
): Storage {
  try {
    const parsed = new URL(url);
    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password ||
      parsed.search ||
      parsed.hash
    )
      throw new Error("Invalid URL");
  } catch {
    throw new StorageError("Redis REST URL must be a valid HTTPS endpoint.");
  }
  if (!token || !/^[a-zA-Z0-9:_-]{1,100}$/.test(prefix))
    throw new StorageError(
      "Redis token or BANKSHIFT_STORAGE_PREFIX is missing or invalid.",
    );
  function key(id: string) {
    validateId(id);
    return `${prefix}:${id}`;
  }
  async function command(args: (string | number)[]): Promise<unknown> {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(args),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error("Storage request failed");
      const body = await response.json();
      if (body.error || !Object.hasOwn(body, "result"))
        throw new Error("Storage command failed");
      return body.result;
    } catch {
      // Never return provider responses, credentials or URLs to the browser.
      throw new StorageError(
        "Persistent storage is unavailable. Check the Redis connection and service limits, then reload to check whether your last action was saved.",
      );
    }
  }
  return {
    async get(id) {
      const result = await command(["GET", key(id)]);
      if (result !== null && typeof result !== "string")
        throw new StorageError(
          "Persistent storage returned an invalid record.",
        );
      return result;
    },
    async set(id, value) {
      if ((await command(["SET", key(id), value])) !== "OK")
        throw new StorageError("Persistent storage did not confirm the write.");
    },
    async compareAndSet(id, expected, value) {
      const result = await command([
        "EVAL",
        compareScript,
        1,
        key(id),
        expected === null ? "missing" : "present",
        expected ?? "",
        value,
      ]);
      if (result === 0) throw conflict();
      if (result !== 1)
        throw new StorageError("Persistent storage did not confirm the write.");
    },
  };
}

export function storage(
  env: Record<string, string | undefined> = process.env,
): Storage {
  const direct = !!(env.UPSTASH_REDIS_REST_URL || env.UPSTASH_REDIS_REST_TOKEN);
  const url = direct ? env.UPSTASH_REDIS_REST_URL : env.KV_REST_API_URL;
  const token = direct ? env.UPSTASH_REDIS_REST_TOKEN : env.KV_REST_API_TOKEN;
  if (url || token) {
    if (!url || !token)
      throw new StorageError(
        "Redis configuration is incomplete. Set both KV_REST_API_URL and KV_REST_API_TOKEN, or both UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.",
      );
    return redisStorage(
      url,
      token,
      env.BANKSHIFT_STORAGE_PREFIX || "bankshift:v1",
    );
  }
  if (env.VERCEL)
    throw new StorageError(
      "Persistent storage is not configured. Connect Upstash Redis to this Vercel project, enable KV_REST_API_URL and KV_REST_API_TOKEN for this deployment environment, then redeploy.",
    );
  // Runtime data must not be traced into deployment artifacts.
  return fileStorage(
    resolve(/* turbopackIgnore: true */ env.BANKSHIFT_DATA_DIR || "./data"),
  );
}
