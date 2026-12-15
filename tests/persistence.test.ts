import { afterEach, describe, expect, it, vi } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { fileStorage, redisStorage, storage } from "../src/server/persistence";

const directories: string[] = [];
function temporaryStore() {
  const dir = mkdtempSync(join(tmpdir(), "bankshift-storage-test-"));
  directories.push(dir);
  return { dir, store: fileStorage(dir) };
}
afterEach(() => {
  vi.unstubAllGlobals();
  for (const dir of directories.splice(0))
    rmSync(dir, { recursive: true, force: true });
});

describe("persistent session storage", () => {
  it("fails clearly on Vercel without Redis, even when a temporary file path is supplied", () => {
    expect(() =>
      storage({ VERCEL: "1", BANKSHIFT_DATA_DIR: "/tmp/data" }),
    ).toThrow("Persistent storage is not configured");
    expect(() =>
      storage({ KV_REST_API_URL: "https://example.upstash.io" }),
    ).toThrow("configuration is incomplete");
    expect(() => storage({ KV_REST_API_TOKEN: "secret" })).toThrow(
      "configuration is incomplete",
    );
  });

  it("preserves existing local records and isolates independent sessions", async () => {
    const { dir, store } = temporaryStore();
    const first = randomUUID(),
      second = randomUUID();
    writeFileSync(join(dir, `${first}.json`), '{"step":3}');
    expect(await store.get(first)).toBe('{"step":3}');
    expect(await store.get(second)).toBeNull();
    await store.compareAndSet(second, null, '{"step":1}');
    expect(await fileStorage(dir).get(second)).toBe('{"step":1}');
    expect(await store.get(first)).toBe('{"step":3}');
    await expect(store.get("../escape")).rejects.toThrow();
  });

  it("allows only one concurrent update from the same snapshot and preserves the winning evidence", async () => {
    const { store } = temporaryStore();
    const id = randomUUID();
    await store.compareAndSet(id, null, '{"events":[]}');
    const first = await store.get(id),
      second = await store.get(id);
    const outcomes = await Promise.allSettled([
      store.compareAndSet(id, first, '{"events":["first decision"]}'),
      store.compareAndSet(id, second, '{"events":["second decision"]}'),
    ]);
    expect(outcomes[0].status).toBe("fulfilled");
    expect(outcomes[1]).toMatchObject({
      status: "rejected",
      reason: { status: 409 },
    });
    expect(await store.get(id)).toBe('{"events":["first decision"]}');
    await expect(
      store.compareAndSet(id, null, "replacement"),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("uses Vercel integration credentials only on server requests and issues an atomic Redis compare/write", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ result: "old snapshot" }))
      .mockResolvedValueOnce(Response.json({ result: 1 }))
      .mockResolvedValueOnce(Response.json({ result: 0 }));
    vi.stubGlobal("fetch", fetchMock);
    const store = storage({
      VERCEL: "1",
      KV_REST_API_URL: "https://example.upstash.io",
      KV_REST_API_TOKEN: "server-secret",
      BANKSHIFT_STORAGE_PREFIX: "test:preview",
    });
    const id = randomUUID();
    const old = await store.get(id);
    await store.compareAndSet(id, old, "new snapshot");
    const [url, options] = fetchMock.mock.calls[1];
    expect(url).toBe("https://example.upstash.io");
    expect(options).toMatchObject({
      cache: "no-store",
      redirect: "error",
      headers: { Authorization: "Bearer server-secret" },
    });
    expect(JSON.parse(options.body)).toEqual([
      "EVAL",
      expect.stringContaining("redis.call('SET'"),
      1,
      `test:preview:${id}`,
      "present",
      "old snapshot",
      "new snapshot",
    ]);
    await expect(
      store.compareAndSet(id, old, "stale update"),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("supports direct Upstash credentials and conditional creation without a file fallback", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ result: 1 }));
    vi.stubGlobal("fetch", fetchMock);
    const store = storage({
      UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
      UPSTASH_REDIS_REST_TOKEN: "secret",
    });
    const id = randomUUID();
    await store.compareAndSet(id, null, "initial state");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).slice(3)).toEqual([
      `bankshift:v1:${id}`,
      "missing",
      "",
      "initial state",
    ]);
  });

  it("reports provider failures without leaking responses or silently using local storage", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          Response.json({ error: "private provider details" }, { status: 401 }),
        ),
    );
    const store = redisStorage(
      "https://example.upstash.io",
      "private-token",
      "test",
    );
    await expect(store.get(randomUUID())).rejects.toMatchObject({
      status: 503,
      message: expect.stringContaining("Persistent storage is unavailable"),
    });
    try {
      await store.set(randomUUID(), "state");
    } catch (e) {
      expect(String(e)).not.toMatch(/private|upstash.io/);
    }
  });

  it("rejects unsafe configuration and invalid provider responses", async () => {
    expect(() =>
      redisStorage("http://example.upstash.io", "secret", "test"),
    ).toThrow("HTTPS endpoint");
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(Response.json({ result: { unexpected: true } })),
    );
    await expect(
      redisStorage("https://example.upstash.io", "secret", "test").get(
        randomUUID(),
      ),
    ).rejects.toThrow("invalid record");
  });
});
