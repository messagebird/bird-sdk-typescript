import { describe, it, expect, vi } from "vitest";
import * as sdk from "../src/index.js";
import { BirdError, BirdAPIError, BirdAuthError, BirdRateLimitError } from "../src/index.js";
import {
  mapResponseToError,
  parseRetryAfter,
  BirdInternalError,
  BirdPreconditionError,
  BirdGoneError,
  BirdTooEarlyError,
  BirdClientClosedRequestError,
  BirdValidationError,
  type NextAction,
} from "../src/errors.js";
import {
  ErrorBodySchema,
  NextActionSchema,
} from "../src/generated/schemas.gen.js";

function headers(init?: Record<string, string>): Headers {
  return new Headers(init);
}

describe("mapResponseToError", () => {
  it("maps a typed body to the right class and carries every field", () => {
    const err = mapResponseToError(401, {
      type: "auth_error",
      code: "E10001",
      name: "InvalidApiKey",
      message: "bad key",
      doc_url: "https://bird.com/docs/api/errors/E10001",
      request_id: "req_1",
    });
    expect(err).toBeInstanceOf(BirdAuthError);
    expect(err).toBeInstanceOf(BirdAPIError);
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe("E10001");
    expect(err.type).toBe("auth_error");
    expect(err.errorName).toBe("InvalidApiKey");
    expect(err.docUrl).toBe("https://bird.com/docs/api/errors/E10001");
    expect(err.requestId).toBe("req_1");
    expect(err.message).toBe("bad key");
  });

  it("attaches retryAfter on rate_limit_error from the Retry-After header", () => {
    const err = mapResponseToError(
      429,
      { type: "rate_limit_error", message: "slow down" },
      headers({ "Retry-After": "60" }),
    );
    expect(err).toBeInstanceOf(BirdRateLimitError);
    expect(err).toBeInstanceOf(BirdAPIError);
    expect(err.statusCode).toBe(429);
    expect((err as BirdRateLimitError).retryAfter).toBe(60);
  });

  it("carries the refusing policy limit from the body, never the message", () => {
    const rateLimit = { policy_key: "email_send", scope: "workspace", window_seconds: 60, limit: 300 };
    const err = mapResponseToError(
      429,
      { error: { type: "rate_limit_error", code: "E01003", message: "slow down", rate_limit: rateLimit } },
      headers({ "Retry-After": "12" }),
    );
    expect(err).toBeInstanceOf(BirdRateLimitError);
    expect(err.rateLimit).toEqual(rateLimit);
    expect(mapResponseToError(429, { type: "rate_limit_error" }, headers()).rateLimit).toBeUndefined();
  });

  it("falls back on status when the body carries no type (non-JSON error)", () => {
    const err = mapResponseToError(502, undefined, headers());
    expect(err).toBeInstanceOf(BirdInternalError); // 5xx → internal_error
    expect(err.statusCode).toBe(502);
  });

  it("infers precondition_error for a bare 412/428 (no body type)", () => {
    expect(mapResponseToError(412, undefined, headers())).toBeInstanceOf(
      BirdPreconditionError,
    );
    expect(mapResponseToError(428, undefined, headers())).toBeInstanceOf(
      BirdPreconditionError,
    );
  });

  it("reads requestId from X-Request-Id when the body omits it", () => {
    const err = mapResponseToError(
      500,
      { type: "internal_error" },
      headers({ "X-Request-Id": "req_hdr" }),
    );
    expect(err.requestId).toBe("req_hdr");
  });

  it("returns the BirdAPIError base for an unknown type", () => {
    const err = mapResponseToError(418, {
      type: "teapot_error",
      message: "no coffee",
    });
    expect(err).toBeInstanceOf(BirdAPIError);
    expect(err.constructor.name).toBe("BirdAPIError");
    expect(err).toBeInstanceOf(BirdError);
    expect(err.statusCode).toBe(418);
  });

  it("surfaces remediation and next from the wire (ADR-0073/0124)", () => {
    const next: NextAction[] = [
      {
        kind: "operation",
        description: "Assign a dedicated IP",
        operation: "assignDedicatedIp",
        params: { pool_id: "pool_123" },
      },
      {
        kind: "external",
        description: "Publish the DKIM record at your DNS provider",
        url: "https://example.test/dns",
      },
      { kind: "wait", description: "Verification is in progress" },
    ];
    const err = mapResponseToError(422, {
      type: "validation_error",
      code: "E11005",
      message: "empty pool",
      remediation: "Assign a dedicated IP to the pool, then retry.",
      next,
      details: [{ param: "to[0].email", message: "invalid address" }],
    }) as BirdValidationError;
    expect(err.remediation).toBe(
      "Assign a dedicated IP to the pool, then retry.",
    );
    expect(err.next).toEqual(next);
    expect(err.details).toEqual([
      { param: "to[0].email", message: "invalid address" },
    ]);
    // A step that is not an operation carries none: the facade must not invent one.
    expect(err.next?.[1].operation).toBeUndefined();
    expect(err.next?.[2].operation).toBeUndefined();
    const aliases: Record<string, string> = {
      name: "errorName",
      doc_url: "docUrl",
      request_id: "requestId",
      vendor_code: "vendorCode",
      rate_limit: "rateLimit",
      incomplete_period: "incompletePeriod",
    };
    for (const key of Object.keys(ErrorBodySchema.properties)) {
      expect(err, `ErrorBody wire field '${key}' is unmapped`).toHaveProperty(
        aliases[key] ?? key,
      );
    }
    for (const key of Object.keys(NextActionSchema.properties)) {
      expect(
        err.next?.some((step) => Object.hasOwn(step, key)),
        `NextAction wire field '${key}' is unmapped`,
      ).toBe(true);
    }
  });

  it("surfaces the refusing quota limit and leaves it absent when none was sent", () => {
    const refused = mapResponseToError(422, {
      type: "validation_error",
      code: "E06009",
      message: "x",
      quota: { quota_key: "webhook_subscriptions_max", scope: "workspace" },
    });
    expect(refused).toBeInstanceOf(BirdValidationError);
    expect(refused.quota).toEqual({ quota_key: "webhook_subscriptions_max", scope: "workspace" });
    const enriched = mapResponseToError(422, {
      type: "validation_error",
      code: "E06009",
      message: "x",
      quota: {
        quota_key: "email_monthly_max",
        scope: "organization",
        limit: 0,
        usage: 0,
        resets_at: "2027-01-01T00:00:00Z",
      },
    });
    expect(enriched.quota).toEqual({
      quota_key: "email_monthly_max",
      scope: "organization",
      limit: 0,
      usage: 0,
      resets_at: "2027-01-01T00:00:00Z",
    });
    expect(mapResponseToError(422, { type: "validation_error", code: "E06009", message: "x" }).quota).toBeUndefined();
  });

  it("surfaces the incomplete period context and leaves it absent when none was sent", () => {
    const incomplete = {
      tag_name: "campaign",
      from: "2026-05-01T00:00:00Z",
      to: "2026-05-02T00:00:00Z",
      reason: "value_limit_exceeded",
      window: "current",
    };
    const refused = mapResponseToError(422, {
      type: "validation_error",
      code: "E01038",
      message: "x",
      incomplete_period: incomplete,
    });
    expect(refused).toBeInstanceOf(BirdValidationError);
    expect(refused.incompletePeriod).toEqual(incomplete);
    expect(mapResponseToError(422, { type: "validation_error", code: "E01038", message: "x" }).incompletePeriod).toBeUndefined();
  });
});

describe("parseRetryAfter", () => {
  it("keeps an oversized numeric minimum above the retry budget", () => {
    expect(parseRetryAfter(headers({ "Retry-After": "9".repeat(320) }))).toBe(Number.MAX_SAFE_INTEGER);
  });

  it("returns undefined for an unparseable value", () => {
    expect(parseRetryAfter(headers({ "Retry-After": "soon" }))).toBeUndefined();
  });

  it.each([
    "Sun, 06 Nov 1994 08:49:37 GMT",
    "Sunday, 06-Nov-94 08:49:37 GMT",
    "Sun Nov  6 08:49:37 1994",
  ])("reads the HTTP-date %s in UTC in a non-UTC process", (date) => {
    vi.stubEnv("TZ", "Asia/Tokyo");
    const now = vi.spyOn(Date, "now").mockReturnValue(Date.UTC(1994, 10, 6, 8, 47, 37));
    try {
      expect(new Date(Date.now()).getTimezoneOffset()).toBe(-540);
      expect(parseRetryAfter(headers({ "Retry-After": date }))).toBe(120);
    } finally {
      now.mockRestore();
      vi.unstubAllEnvs();
    }
  });

  it("reads legacy HTTP dates with only standard UTC date parsing available", () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(Date.UTC(2026, 10, 6, 8, 47, 37));
    const nativeParse = Date.parse;
    const parse = vi.spyOn(Date, "parse").mockImplementation((input) =>
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(input) ? nativeParse(input) : NaN,
    );
    try {
      expect(parseRetryAfter(headers({ "Retry-After": "Fri Nov  6 08:49:37 2026" }))).toBe(120);
      expect(parseRetryAfter(headers({ "Retry-After": "Thursday, 06-Nov-70 08:47:37 GMT" }))).toBe(
        (Date.UTC(2070, 10, 6, 8, 47, 37) - Date.now()) / 1000,
      );
      expect(parseRetryAfter(headers({ "Retry-After": "Friday, 06-Nov-76 08:47:38 GMT" }))).toBeUndefined();
      expect(parseRetryAfter(headers({ "Retry-After": "Fri Nov 31 08:49:37 2026" }))).toBeUndefined();
    } finally {
      parse.mockRestore();
      now.mockRestore();
    }
  });

  it.each([
    ["Fri, 06 Nov 2026 08:49:37 GMT", 120],
    ["Friday, 06-Nov-26 08:49:37 GMT", 120],
    ["Ven, 06 Nov 2026 08:49:37 GMT", undefined],
    ["Vendredi, 06-Nov-26 08:49:37 GMT", undefined],
    ["Ven Nov  6 08:49:37 2026", undefined],
    ["Thu, 06 Nov 2026 08:49:37 GMT", undefined],
    ["Fri, 06-Nov-26 08:49:37 GMT", undefined],
    ["FRI Nov  6 08:49:37 2026", undefined],
  ] as const)("checks the HTTP weekday in %s", (date, seconds) => {
    const now = vi.spyOn(Date, "now").mockReturnValue(Date.UTC(2026, 10, 6, 8, 47, 37));
    try {
      expect(parseRetryAfter(headers({ "Retry-After": date }))).toBe(seconds);
    } finally {
      now.mockRestore();
    }
  });

  it("a negative Retry-After leaves retryAfter unset on the rate-limit error", () => {
    const err = mapResponseToError(
      429,
      { type: "rate_limit_error" },
      headers({ "Retry-After": "-5" }),
    );
    expect((err as BirdRateLimitError).retryAfter).toBeUndefined();
  });
});

describe("error type coverage", () => {
  // The classes are hand-listed, so a type the spec adds would otherwise reach
  // callers as the bare base class; too_early_error shipped that way.
  it("maps every ErrorBody type to its own exported class", () => {
    const seen = new Set<unknown>();
    for (const type of ErrorBodySchema.properties.type.enum) {
      const err = mapResponseToError(400, { type });
      expect(err.constructor, type).not.toBe(BirdAPIError);
      expect(seen.has(err.constructor), `${type} shares a class`).toBe(false);
      seen.add(err.constructor);
      expect((sdk as Record<string, unknown>)[err.constructor.name], `${err.constructor.name} export`).toBe(err.constructor);
      expect(err.type).toBe(type);
    }
  });

  it("infers the type of a bodyless 410, 425 and 499", () => {
    expect(mapResponseToError(410, undefined, headers())).toBeInstanceOf(BirdGoneError);
    expect(mapResponseToError(425, undefined, headers())).toBeInstanceOf(BirdTooEarlyError);
    expect(mapResponseToError(499, undefined, headers())).toBeInstanceOf(BirdClientClosedRequestError);
  });
});
