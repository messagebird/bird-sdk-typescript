// Error hierarchy for the Bird SDK.
//
// One class per error `type` (clients branch on the coarse `type`,
// never on individual codes). Two transport classes cover failures with no HTTP
// response. Scalar fields on the error objects are camelCase — these are
// SDK-constructed objects, not wire data (the Stripe/OpenAI-node convention:
// snake data, camel code). Nested wire payloads (validation `details`) pass
// through as-is.
//
// `mapResponseToError` is the single place a non-2xx response becomes a thrown
// error; the request core calls it once a response is terminal.

/** Root of the hierarchy. Catch this to catch anything the SDK throws. */
export class BirdError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BirdError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Network-level failure with no HTTP response (DNS, refused, socket hangup). */
export class BirdConnectionError extends BirdError {
  constructor(message: string) {
    super(message);
    this.name = "BirdConnectionError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** A single attempt exceeded its timeout. Retryable. */
export class BirdTimeoutError extends BirdError {
  readonly timeoutMs: number;
  constructor(message: string, timeoutMs: number) {
    super(message);
    this.name = "BirdTimeoutError";
    this.timeoutMs = timeoutMs;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * An API call on a client constructed without `apiKey` (a receiver-only
 * client, which can still `unwrap` webhooks). Thrown before any request.
 */
export class BirdMissingApiKeyError extends BirdError {
  constructor(message: string) {
    super(message);
    this.name = "BirdMissingApiKeyError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** A webhook payload failed signature verification (bad signature, stale timestamp, malformed headers). */
export class BirdWebhookVerificationError extends BirdError {
  constructor(message: string) {
    super(message);
    this.name = "BirdWebhookVerificationError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** One per-field validation failure (the `details` array on a 422). */
export interface ErrorDetail {
  /** Dotted field path, e.g. `to[0].email`, `subject`, `.`. */
  param: string;
  /** What is wrong with this field. */
  message: string;
  /** A stable problem code, present when one field can be refused for several reasons. */
  code?: string;
}

/**
 * One recovery step the server suggests. Read `kind` before `operation`: only an
 * `operation` step carries one.
 */
export interface NextAction {
  /**
   * What to do about this step: `operation` calls the operation named in
   * `operation` and reads again, `external` acts somewhere this API does not
   * reach, `wait` reads again later, `terminal` means nothing resolves this so
   * stop retrying. A value this SDK version does not know is display-only: show
   * `description` and offer no action.
   */
  kind: string;
  /** Short human-readable label for the step, suitable for display. */
  description: string;
  /** operationId to call. Present only when `kind` is `operation`. */
  operation?: string;
  /**
   * Parameters that address `operation`, by name — every parameter the call
   * needs, so it can be made from this step alone. A request body, when the
   * operation takes one, is described by the operation and never appears here.
   */
  params?: Record<string, string>;
  /**
   * A URL to open. Present only when `kind` is `external`, and only when the step
   * has one; an external step with nothing to open is normal.
   */
  url?: string;
}

/**
 * The quota limit that refused a resource change. `scope` is `organization`
 * for the limit shared by every workspace in the organization, or `workspace`
 * for a limit set on the workspace itself.
 */
export interface QuotaContext {
  quota_key: string;
  scope: string;
  /** Effective limit for the refusing scope, when available. */
  limit?: number;
  /** Current usage against the refusing scope before this request, when available. */
  usage?: number;
  /** ISO-8601 timestamp when a periodic allowance resets, when applicable. */
  resets_at?: string;
}

/**
 * The incomplete sub-range when per-value tag statistics are unavailable (`E01038`).
 */
export interface IncompletePeriodContext {
  tag_name?: string;
  from: string;
  to: string;
  reason: string;
  window: string;
}

/** One verification requirement blocking the action, with the flow that resolves it. */
/**
 * The policy limit that refused a request. `scope` is `organization` for the
 * limit shared by every workspace in the organization, or `workspace` for a
 * limit set on the workspace itself.
 */
export interface RateLimitContext {
  policy_key: string;
  scope: string;
  window_seconds: number;
  limit: number;
}

/** Constructor fields shared by every API error, mapped from the wire body. */
export interface BirdAPIErrorFields {
  statusCode: number;
  /** Opaque, stable error code (`E#####`). */
  code: string;
  /** Coarse category — the value callers branch on. */
  type: string;
  /** Human-readable slug for logs. Paired with `code`, never replaces it. */
  errorName: string;
  message: string;
  /** Stable link to the docs page for this code. */
  docUrl: string;
  /** Correlation ID — also the `X-Request-Id` response header. */
  requestId: string;
  /** Minimum wait in seconds when the response carries a usable Retry-After header. */
  retryAfter?: number;
  /** Offending field, when applicable. */
  param?: string;
  /** Verbatim code from a downstream system (SMTP reply, payment decline). */
  vendorCode?: string;
  /** Human recovery line for this error, when a recovery is known. */
  remediation?: string;
  /** Recovery steps for this error, in the order to take them. */
  next?: NextAction[];
  /** The rate-limit policy limit that refused the request, on a `rate_limit_error` from a policy. */
  rateLimit?: RateLimitContext;
  /** The quota limit that refused a resource change, when a quota refused the request. */
  quota?: QuotaContext;
  /** The incomplete sub-range when per-value tag statistics are unavailable. */
  incompletePeriod?: IncompletePeriodContext;
  /** Verification requirements blocking this action, when it is blocked pending verification. */
}

/** The server returned an error body. Base for every `type`-specific class. */
export class BirdAPIError extends BirdError {
  readonly statusCode: number;
  readonly code: string;
  readonly type: string;
  readonly errorName: string;
  readonly docUrl: string;
  readonly requestId: string;
  readonly retryAfter?: number;
  readonly param?: string;
  readonly vendorCode?: string;
  readonly remediation?: string;
  readonly next?: NextAction[];
  readonly rateLimit?: RateLimitContext;
  readonly quota?: QuotaContext;
  readonly incompletePeriod?: IncompletePeriodContext;

  constructor(fields: BirdAPIErrorFields) {
    super(fields.message);
    this.name = "BirdAPIError";
    this.statusCode = fields.statusCode;
    this.code = fields.code;
    this.type = fields.type;
    this.errorName = fields.errorName;
    this.docUrl = fields.docUrl;
    this.requestId = fields.requestId;
    this.retryAfter = fields.retryAfter;
    this.param = fields.param;
    this.vendorCode = fields.vendorCode;
    this.remediation = fields.remediation;
    this.next = fields.next;
    this.rateLimit = fields.rateLimit;
    this.quota = fields.quota;
    this.incompletePeriod = fields.incompletePeriod;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

// One class per `type` enum value. The plain ones add nothing beyond the base;
// they exist so callers can `instanceof BirdNotFoundError` rather than compare
// strings, and so the special-field classes have peers.

/** 401 — authentication failed or missing. */
export class BirdAuthError extends BirdAPIError {
  constructor(fields: BirdAPIErrorFields) {
    super(fields);
    this.name = "BirdAuthError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** 403 — authenticated but not allowed. */
export class BirdPermissionError extends BirdAPIError {
  constructor(fields: BirdAPIErrorFields) {
    super(fields);
    this.name = "BirdPermissionError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** 404 — resource does not exist. */
export class BirdNotFoundError extends BirdAPIError {
  constructor(fields: BirdAPIErrorFields) {
    super(fields);
    this.name = "BirdNotFoundError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** 409 — semantic conflict (e.g. a unique value already taken). */
export class BirdConflictError extends BirdAPIError {
  constructor(fields: BirdAPIErrorFields) {
    super(fields);
    this.name = "BirdConflictError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** 400 — malformed request. */
export class BirdBadRequestError extends BirdAPIError {
  constructor(fields: BirdAPIErrorFields) {
    super(fields);
    this.name = "BirdBadRequestError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** 402 — billing/balance problem. */
export class BirdBillingError extends BirdAPIError {
  constructor(fields: BirdAPIErrorFields) {
    super(fields);
    this.name = "BirdBillingError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** 412/428 — a precondition was not met. */
export class BirdPreconditionError extends BirdAPIError {
  constructor(fields: BirdAPIErrorFields) {
    super(fields);
    this.name = "BirdPreconditionError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** 413 — request body too large. */
export class BirdPayloadTooLargeError extends BirdAPIError {
  constructor(fields: BirdAPIErrorFields) {
    super(fields);
    this.name = "BirdPayloadTooLargeError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** 500 — unexpected server error. */
export class BirdInternalError extends BirdAPIError {
  constructor(fields: BirdAPIErrorFields) {
    super(fields);
    this.name = "BirdInternalError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** 501 — endpoint not implemented. */
export class BirdNotImplementedError extends BirdAPIError {
  constructor(fields: BirdAPIErrorFields) {
    super(fields);
    this.name = "BirdNotImplementedError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** 421 — request reached the wrong region. */
export class BirdMisdirectedError extends BirdAPIError {
  constructor(fields: BirdAPIErrorFields) {
    super(fields);
    this.name = "BirdMisdirectedError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** 503 — service temporarily unavailable. */
export class BirdServiceUnavailableError extends BirdAPIError {
  constructor(fields: BirdAPIErrorFields) {
    super(fields);
    this.name = "BirdServiceUnavailableError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** 410 — the resource was permanently removed. */
export class BirdGoneError extends BirdAPIError {
  constructor(fields: BirdAPIErrorFields) {
    super(fields);
    this.name = "BirdGoneError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** 425 — too early to process; wait briefly and retry. */
export class BirdTooEarlyError extends BirdAPIError {
  constructor(fields: BirdAPIErrorFields) {
    super(fields);
    this.name = "BirdTooEarlyError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** 499 — the connection closed before the response was ready. */
export class BirdClientClosedRequestError extends BirdAPIError {
  constructor(fields: BirdAPIErrorFields) {
    super(fields);
    this.name = "BirdClientClosedRequestError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** 422 — field validation failed; `details` carries the per-field errors. */
export class BirdValidationError extends BirdAPIError {
  readonly details: ErrorDetail[];
  constructor(fields: BirdAPIErrorFields & { details: ErrorDetail[] }) {
    super(fields);
    this.name = "BirdValidationError";
    this.details = fields.details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** 429 — rate limited; `retryAfter` is the server-advised wait in seconds. */
export class BirdRateLimitError extends BirdAPIError {
  constructor(fields: BirdAPIErrorFields) {
    super(fields);
    this.name = "BirdRateLimitError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Shape of the wire error body (`ErrorBody`), snake_case as sent. */
interface WireErrorBody {
  type?: string;
  code?: string;
  name?: string;
  message?: string;
  doc_url?: string;
  request_id?: string;
  param?: string;
  vendor_code?: string;
  details?: ErrorDetail[];
  remediation?: string;
  next?: NextAction[];
  rate_limit?: RateLimitContext;
  quota?: QuotaContext;
  incomplete_period?: IncompletePeriodContext;
}

const httpWeekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const httpMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Parse `Retry-After` (delta-seconds or HTTP-date) into whole seconds. A
 * negative or unparseable value yields `undefined` — a negative wait is
 * meaningless, so both the user-facing `retryAfter` and the retry loop treat it
 * as "no server advice". Round up so a retry never precedes an HTTP-date.
 */
export function parseRetryAfter(headers?: Headers): number | undefined {
  const header = headers?.get("Retry-After");
  if (!header) return undefined;
  if (/^[0-9]+$/.test(header)) return Math.min(Number(header), Number.MAX_SAFE_INTEGER);

  // Legacy HTTP dates are UTC, but runtimes choose how to parse non-ISO strings.
  const parts =
    /^(?<weekday>[A-Za-z]{3}), (?<day>\d{2}) (?<month>[A-Za-z]{3}) (?<year>\d{4}) (?<time>\d{2}:\d{2}:\d{2}) GMT$/.exec(header)?.groups ??
    /^(?<weekday>[A-Za-z]+), (?<day>\d{2})-(?<month>[A-Za-z]{3})-(?<year>\d{2}) (?<time>\d{2}:\d{2}:\d{2}) GMT$/.exec(header)?.groups ??
    /^(?<weekday>[A-Za-z]{3}) (?<month>[A-Za-z]{3}) (?<day>[ 0-9]\d) (?<time>\d{2}:\d{2}:\d{2}) (?<year>\d{4})$/.exec(header)?.groups;
  if (!parts) return undefined;
  const month = httpMonths.indexOf(parts.month!) + 1;
  if (!month) return undefined;

  const now = Date.now();
  let year = Number(parts.year);
  let latest = Infinity;
  const rfc850 = parts.year!.length === 2;
  if (rfc850) {
    // RFC 9110 §5.6.7 resolves a two-digit year to at most 50 years in the future.
    const cutoff = new Date(now);
    const cutoffYear = cutoff.getUTCFullYear() + 50;
    latest = cutoff.setUTCFullYear(cutoffYear);
    year = cutoffYear - ((cutoffYear - year) % 100);
  }
  const date = [String(year).padStart(4, "0"), String(month).padStart(2, "0"), parts.day!.trim().padStart(2, "0")].join("-");
  const timestamp = `${date}T${parts.time}.000Z`;
  const at = Date.parse(timestamp);
  const parsed = new Date(at);
  if (!Number.isFinite(at) || at < now || at > latest || parsed.toISOString() !== timestamp) return undefined;
  const weekday = httpWeekdays[parsed.getUTCDay()]!;
  if (parts.weekday !== (rfc850 ? weekday : weekday.slice(0, 3))) return undefined;
  return Math.ceil((at - now) / 1000);
}

// Status → type fallback for non-JSON error bodies (proxy 502s, etc.) where the
// body carries no `type`.
function inferType(status: number): string {
  switch (status) {
    case 400:
      return "bad_request_error";
    case 401:
      return "auth_error";
    case 402:
      return "billing_error";
    case 403:
      return "permission_error";
    case 404:
      return "not_found_error";
    case 409:
      return "conflict_error";
    case 410:
      return "gone_error";
    case 412:
    case 428:
      return "precondition_error";
    case 413:
      return "payload_too_large_error";
    case 421:
      return "misdirected_error";
    case 422:
      return "validation_error";
    case 425:
      return "too_early_error";
    case 429:
      return "rate_limit_error";
    case 499:
      return "client_closed_request_error";
    case 501:
      return "not_implemented_error";
    case 503:
      return "service_unavailable_error";
    default:
      return status >= 500 ? "internal_error" : "bad_request_error";
  }
}

/**
 * Map a non-2xx response to the right `BirdAPIError` subclass. The single place
 * the SDK turns a wire error into a thrown error.
 */
export function mapResponseToError(
  status: number,
  body: unknown,
  headers?: Headers,
  retryAfter = parseRetryAfter(headers),
): BirdAPIError {
  // The API wraps errors as `{ "error": { … } }`; unwrap it (tolerating a bare
  // top-level body and a non-object body) so the wire type/code/message/request_id
  // are read, not defaulted. Without this the type was only ever inferred from the
  // HTTP status and code/request_id were dropped.
  const raw = (body ?? {}) as Record<string, unknown>;
  const b =
    (raw.error as WireErrorBody | undefined) ?? (raw as WireErrorBody) ?? {};
  const fields: BirdAPIErrorFields = {
    statusCode: status,
    code: b.code ?? "unknown",
    type: b.type ?? inferType(status),
    errorName: b.name ?? "",
    message: b.message ?? `Request failed with status ${status}`,
    docUrl: b.doc_url ?? "",
    requestId: b.request_id ?? headers?.get("X-Request-Id") ?? "",
    retryAfter,
    param: b.param,
    vendorCode: b.vendor_code,
    remediation: b.remediation,
    next: b.next ?? [], // normalize a null/absent wire `next` to [] so callers can always iterate
    rateLimit: b.rate_limit,
    quota: b.quota,
    incompletePeriod: b.incomplete_period,
  };

  switch (fields.type) {
    case "auth_error":
      return new BirdAuthError(fields);
    case "permission_error":
      return new BirdPermissionError(fields);
    case "not_found_error":
      return new BirdNotFoundError(fields);
    case "conflict_error":
      return new BirdConflictError(fields);
    case "bad_request_error":
      return new BirdBadRequestError(fields);
    case "billing_error":
      return new BirdBillingError(fields);
    case "precondition_error":
      return new BirdPreconditionError(fields);
    case "payload_too_large_error":
      return new BirdPayloadTooLargeError(fields);
    case "internal_error":
      return new BirdInternalError(fields);
    case "not_implemented_error":
      return new BirdNotImplementedError(fields);
    case "misdirected_error":
      return new BirdMisdirectedError(fields);
    case "service_unavailable_error":
      return new BirdServiceUnavailableError(fields);
    case "gone_error":
      return new BirdGoneError(fields);
    case "too_early_error":
      return new BirdTooEarlyError(fields);
    case "client_closed_request_error":
      return new BirdClientClosedRequestError(fields);
    case "rate_limit_error":
      return new BirdRateLimitError(fields);
    case "validation_error":
      return new BirdValidationError({ ...fields, details: b.details ?? [] });
    default:
      return new BirdAPIError(fields);
  }
}
