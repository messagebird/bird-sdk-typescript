import { describe, it, expect, vi } from "vitest";
import {
  BirdHTTPClient,
  type AttemptContext,
  type FetchOutcome,
} from "../../src/core/http.js";
import {
  BirdConflictError,
  BirdConnectionError,
  BirdRateLimitError,
  BirdServiceUnavailableError,
  BirdTimeoutError,
  BirdValidationError,
} from "../../src/errors.js";

function ok<T>(data: T): FetchOutcome<T> {
  return { data, response: new Response(null, { status: 200 }) };
}

function fail(status: number, error: unknown, headers?: Record<string, string>): FetchOutcome<never> {
  return { error, response: new Response(null, { status, headers }) };
}

/** A thunk that yields scripted outcomes in order (last one repeats), recording each attempt's context. */
function scripted(outcomes: FetchOutcome<unknown>[]) {
  const contexts: AttemptContext[] = [];
  let i = 0;
  const thunk = (ctx: AttemptContext) => {
    contexts.push(ctx);
    const out = outcomes[Math.min(i, outcomes.length - 1)];
    i += 1;
    return Promise.resolve(out as FetchOutcome<unknown>);
  };
  return { thunk, contexts, calls: () => i };
}

const core = new BirdHTTPClient({ timeout: 1_000, maxRetries: 2 });

describe("BirdHTTPClient.request — retry matrix", () => {
  it("honors the full automatic wait and retries a mutation with the same key", async () => {
    vi.useFakeTimers();
    try {
      const s = scripted([
        fail(429, { type: "rate_limit_error" }, { "Retry-After": "60" }),
        ok({ id: "em_1" }),
      ]);
      const pending = core.request(s.thunk, { method: "POST" });
      await vi.advanceTimersByTimeAsync(59_999);
      expect(s.calls()).toBe(1);
      await vi.advanceTimersByTimeAsync(1);
      await expect(pending).resolves.toMatchObject({ data: { id: "em_1" } });
      expect(s.calls()).toBe(2);
      expect(s.contexts[0].idempotencyKey).toBeTruthy();
      expect(s.contexts[1].idempotencyKey).toBe(s.contexts[0].idempotencyKey);
    } finally {
      vi.useRealTimers();
    }
  });

  it("returns the original rate limit when Retry-After exceeds the automatic wait", async () => {
    vi.useFakeTimers();
    try {
      const s = scripted([
        fail(
          429,
          { error: { type: "rate_limit_error", code: "E01003", message: "Too many requests" } },
          { "Retry-After": "61", "X-Request-Id": "req_1" },
        ),
        ok({ id: "em_1" }),
      ]);
      const result = core.request(s.thunk, { method: "POST" }).catch((error: unknown) => error);
      await vi.advanceTimersByTimeAsync(0);
      expect(vi.getTimerCount()).toBe(0);
      const error = await result;
      expect(error).toBeInstanceOf(BirdRateLimitError);
      expect(error).toMatchObject({
        statusCode: 429,
        code: "E01003",
        message: "Too many requests",
        retryAfter: 61,
        requestId: "req_1",
      });
      expect(s.calls()).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it.each(["+61", "1e2"])("uses fallback backoff for malformed Retry-After %s", async (header) => {
    vi.useFakeTimers();
    try {
      const s = scripted([fail(429, {}, { "Retry-After": header }), ok({ id: "em_1" })]);
      const result = core.request(s.thunk, { method: "GET" }).catch((error: unknown) => error);
      await vi.advanceTimersByTimeAsync(500);
      expect(await result).toMatchObject({ data: { id: "em_1" } });
      expect(s.calls()).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("returns a 503 whose HTTP-date exceeds the wait limit by a fraction of a second", async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2040-01-01T00:00:00.750Z"));
      const retryDate = new Date(Date.now() + 60_250).toUTCString();
      const s = scripted([fail(503, {}, { "Retry-After": retryDate })]);
      const result = core.request(s.thunk, { method: "GET" }).catch((error: unknown) => error);
      await vi.advanceTimersByTimeAsync(0);
      expect(vi.getTimerCount()).toBe(0);
      expect(await result).toBeInstanceOf(BirdServiceUnavailableError);
      expect(s.calls()).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("retries a BirdConnectionError the transport throws", async () => {
    let calls = 0;
    const thunk = () => {
      calls += 1;
      if (calls === 1) throw new BirdConnectionError("storage unreachable");
      return Promise.resolve(ok({ id: "media_1" }) as FetchOutcome<unknown>);
    };
    const { data } = await core.request(thunk, { method: "GET" });
    expect(calls).toBe(2);
    expect(data).toEqual({ id: "media_1" });
  });

  it("does NOT retry a 409 conflict", async () => {
    const s = scripted([fail(409, { type: "conflict_error" })]);
    await expect(core.request(s.thunk, { method: "POST" })).rejects.toBeInstanceOf(BirdConflictError);
    expect(s.calls()).toBe(1);
  });

  it("does NOT retry a 422 validation error", async () => {
    const s = scripted([fail(422, { type: "validation_error", details: [] })]);
    await expect(core.request(s.thunk, { method: "POST" })).rejects.toBeInstanceOf(BirdValidationError);
    expect(s.calls()).toBe(1);
  });

  it("exhausts retries on persistent 503 then throws the mapped error", async () => {
    const s = scripted([fail(503, { type: "service_unavailable_error" }, { "Retry-After": "0" })]);
    await expect(core.request(s.thunk, { method: "GET" })).rejects.toBeInstanceOf(BirdServiceUnavailableError);
    expect(s.calls()).toBe(3); // initial + 2 retries
  });
});

describe("BirdHTTPClient.request — idempotency", () => {
  it("generates a key for mutations and reuses it across retries", async () => {
    const s = scripted([
      fail(503, { type: "service_unavailable_error" }, { "Retry-After": "0" }),
      ok({ id: "em_1" }),
    ]);
    await core.request(s.thunk, { method: "POST" });
    expect(s.contexts).toHaveLength(2);
    expect(s.contexts[0].idempotencyKey).toBeTruthy();
    expect(s.contexts[1].idempotencyKey).toBe(s.contexts[0].idempotencyKey);
  });
});

describe("BirdHTTPClient.request — timeout & abort", () => {
  it("throws BirdTimeoutError when an attempt exceeds the per-attempt timeout", async () => {
    // Thunk never resolves except when its (composed) signal aborts.
    const thunk = (ctx: AttemptContext) =>
      new Promise<FetchOutcome<unknown>>((_, reject) => {
        ctx.signal.addEventListener("abort", () => reject(ctx.signal.reason), { once: true });
      });
    await expect(
      core.request(thunk, { method: "GET", timeout: 20, maxRetries: 0 }),
    ).rejects.toBeInstanceOf(BirdTimeoutError);
  });

  it("propagates a caller abort as AbortError without calling the thunk", async () => {
    const s = scripted([ok({ ok: true })]);
    const aborted = AbortSignal.abort();
    await expect(
      core.request(s.thunk, { method: "GET", signal: aborted }),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(s.calls()).toBe(0);
  });
});
