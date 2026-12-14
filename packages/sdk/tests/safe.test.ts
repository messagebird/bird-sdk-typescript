import { recordFetch as fakeFetch, optionalJsonResponse as jsonRes, jsonResponse } from "./transport.js";
import { describe, it, expect } from "vitest";
import { BirdClient } from "../src/client.js";
import { BirdError, BirdPermissionError, BirdRateLimitError, BirdServiceUnavailableError } from "../src/index.js";

const client = (fn: typeof fetch) => new BirdClient({ apiKey: "bk_eu1_x", fetch: fn });

describe(".safe()", () => {
  it("does not swallow into a BirdError: an abort rejection is the native AbortError", async () => {
    const { fn } = fakeFetch(() => jsonRes(200, {}));
    const ac = new AbortController();
    ac.abort();
    const err = await client(fn)
      .request({ method: "GET", path: "/v1/things" }, { signal: ac.signal })
      .safe()
      .catch((e: unknown) => e);
    expect(err).not.toBeInstanceOf(BirdError);
    expect((err as Error).name).toBe("AbortError");
  });

  it("rejects with the caller's reason when a long-delay error body is aborted", async () => {
    const ac = new AbortController();
    const reason = new DOMException("Caller cancelled the request", "AbortError");
    const { fn, calls } = fakeFetch(() => {
      const body = new ReadableStream<Uint8Array>({
        pull(controller) {
          ac.abort(reason);
          controller.error(reason);
        },
      }, { highWaterMark: 0 });
      return new Response(body, { status: 429, headers: { "Retry-After": "120" } });
    });

    await expect(client(fn).request({ method: "GET", path: "/v1/things" }, { signal: ac.signal }).safe())
      .rejects.toBe(reason);
    expect(calls).toHaveLength(1);
  });

  it.each([
    [429, BirdRateLimitError],
    [503, BirdServiceUnavailableError],
  ] as const)("returns the original %i refusal and advice when the caller can retry later", async (status, errorType) => {
    const { fn, calls } = fakeFetch(() => jsonResponse(status, {}, {
      "Retry-After": "120", "X-Request-Id": "req_outage",
    }));
    const result = await client(fn).request({ method: "GET", path: "/v1/things" }).safe();
    expect(result.error).toBeInstanceOf(errorType);
    expect(result.error).toMatchObject({ statusCode: status, retryAfter: 120, requestId: "req_outage" });
    expect(result.response).toBeNull();
    expect(calls).toHaveLength(1);
  });

  it("list().safe() resolves the first page as a result with its response", async () => {
    const message = { id: "em_1", subject: "Hi", status: "accepted" };
    const { fn } = fakeFetch(() =>
      jsonRes(200, { data: [message], next_cursor: null, prev_cursor: null, refresh_cursor: null }),
    );
    const { data, error, response } = await client(fn).email.list().safe();
    expect(error).toBeNull();
    expect(data?.data[0].id).toBe("em_1");
    expect(response?.status).toBe(200);
  });

  it("list().safe() returns the error and a null response on failure", async () => {
    const { fn } = fakeFetch(() => jsonRes(403, { type: "permission_error", message: "denied" }));
    const { data, error, response } = await client(fn).email.list().safe();
    expect(data).toBeNull();
    expect(response).toBeNull();
    expect(error).toBeInstanceOf(BirdPermissionError);
    expect(error).toBeInstanceOf(BirdError);
  });
});

