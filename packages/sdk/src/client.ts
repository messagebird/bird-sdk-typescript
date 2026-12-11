import {
  createClient,
  createConfig,
  type Client,
} from "./generated/client/index.js";
import { baseUrlForRegion, mtlsBaseUrlForRegion, regionFromApiKey } from "./region.js";
import {
  certificateFetch,
  checkClientCertificate,
  type ClientCertificateOptions,
} from "./core/client-certificate.js";
import { createRequestPresenceValidator } from "./core/requestPresence.js";
import { requiredNullableRules } from "./core/requestPresence.gen.js";
import {
  detectCallerInfo,
  normalizeModel,
  clientEnrichmentDisabled,
} from "./detect-caller.js";
import {
  BirdHTTPClient,
  type AttemptContext,
  type FetchOutcome,
} from "./core/http.js";
import {
  apiPromise,
  type APIPromise,
  type RequestOptions,
} from "./core/result.js";
import { EmailResource, type EmailChannelDefaults } from "./resources/email.js";
import { AudiencesResource } from "./resources/audiences.gen.js";
import { DomainsResource } from "./resources/domains.gen.js";
import { SuppressionsResource } from "./resources/suppressions.gen.js";
import { ContactPropertiesResource } from "./resources/contactProperties.gen.js";
import { ContactsResource } from "./resources/contacts.js";
import { LabelsResource } from "./resources/labels.gen.js";
import { PreferencesResource } from "./resources/preferences.js";
import { AssetsResource } from "./resources/assets.js";
import { BroadcastsResource } from "./resources/broadcasts.js";
import { OrganizationResource } from "./resources/organization.js";
import { WorkspaceResource } from "./resources/workspace.js";
import { AmbResource } from "./resources/amb.js";
import { EsimResource } from "./resources/esim.js";
import { SmsResource } from "./resources/sms.js";
import { SmsKeywordRulesResource } from "./resources/smsKeywordRules.gen.js";
import { SmsSuppressionsResource } from "./resources/smsSuppressions.gen.js";
import { SmsTemplatesResource } from "./resources/smsTemplates.js";
import { WhatsappResource } from "./resources/whatsapp.js";
import { VoiceResource } from "./resources/voice.js";
import { VerifyResource } from "./resources/verify.js";
import { WebhookCallbacksResource } from "./resources/webhookCallbacks.js";
import { WebhooksResource, type WebhookOptions } from "./resources/webhooks.js";
import {
  RealtimeResource,
  type RealtimeOptions,
} from "./resources/realtime.js";
import { LookupResource } from "./resources/lookup.gen.js";
import { NumbersResource } from "./resources/numbers.js";
import { ComplianceRequirementsResource } from "./resources/complianceRequirements.gen.js";
import { ComplianceSubmissionsResource } from "./resources/complianceSubmissions.gen.js";
import { SmsSendersResource } from "./resources/smsSenders.gen.js";
import { SmsSenderRequirementsResource } from "./resources/smsSenderRequirements.gen.js";
import { SmsSenderRegistrationsResource } from "./resources/smsSenderRegistrations.gen.js";
import { BillingRatesResource } from "./resources/billingRates.gen.js";
import { BillingWalletsResource } from "./resources/billingWallets.gen.js";
import { ComplianceAttachmentsResource } from "./resources/complianceAttachments.js";
import { ComplianceDocumentTemplatesResource } from "./resources/complianceDocumentTemplates.js";
import { ComplianceIdentitiesResource } from "./resources/complianceIdentities.gen.js";
import { BirdError, BirdMissingApiKeyError } from "./errors.js";

// The SDK's own version, sent as User-Agent. Injected at build time from
// package.json (tsdown/vitest `define`) so it never drifts from the published
// version. The Bird API version (X-Bird-API-Version) is deferred; see
// sdk-build-ledger #3.
declare const __SDK_VERSION__: string;
const DEFAULT_TIMEOUT_MS = 60_000;
const DEFAULT_MAX_RETRIES = 2;

export interface BirdClientOptions {
  /**
   * Required for API calls. A webhook receiver may omit it and configure only
   * `webhooks: { secret }`; API methods on such a client throw
   * {@link BirdMissingApiKeyError}.
   */
  apiKey?: string;
  /** Explicit base URL; overrides region resolution. For local/self-hosted use. */
  baseUrl?: string;
  /** Region override (e.g. `"eu1"`); the API key prefix is used by default. */
  region?: string;
  /** Per-attempt timeout in ms. Default 60_000. */
  timeout?: number;
  /** Max retry attempts on retryable failures (429, 5xx, network). Default 2. */
  maxRetries?: number;
  /** Custom fetch for testing, proxying, or edge-runtime adapters. Default global fetch. */
  fetch?: typeof fetch;
  /** Node.js only, with the optional `undici` dependency. Selects the region's mTLS endpoint unless `baseUrl` is set. */
  clientCertificate?: ClientCertificateOptions;
  /** Headers added to every request. SDK-internal headers win on conflict. */
  defaultHeaders?: Record<string, string>;
  /**
   * Email channel defaults. Any field set here may be omitted in
   * `bird.email.send` (the type enforces this); the per-send value wins.
   */
  email?: EmailChannelDefaults;
  /** Webhook config. `secret` is the default used by `bird.webhooks.unwrap`. */
  webhooks?: WebhookOptions;
  /**
   * Realtime app credentials. Every `bird.realtime.*` call authenticates to the
   * Realtime edge with this key/secret pair; a call's options can override it.
   */
  realtime?: RealtimeOptions;
}

/** A raw request for the `bird.request` escape hatch. */
export interface BirdRequest {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /**
   * Absolute path on the API host, e.g. `/v1/email/domains`; must start
   * with a single `/`.
   */
  path: string;
  query?: Record<string, string | number | boolean | undefined>;
  /** JSON request body. */
  body?: unknown;
  headers?: Record<string, string>;
}

// Extract the email-channel defaults from the literal options type. The result
// is `undefined` when none were set and controls whether `send` requires `from`.
type EmailDefaultsOf<O> = O extends {
  email: infer E extends EmailChannelDefaults;
}
  ? E
  : undefined;

function withoutCallerHeaders(
  headers?: Record<string, string>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(headers ?? {}).filter(
      ([key]) =>
        ![
          "bird-caller",
          "bird-caller-source",
          "bird-caller-execution",
        ].includes(key.toLowerCase()),
    ),
  );
}

// Precedence: explicit baseUrl, then explicit region, then the key's region
// prefix. There is no region-less data-plane host, so an unresolvable region
// throws — except on a keyless (receiver-only) client, which never makes a
// request; there the error moves to the first API call.
function resolveBaseUrl(options: BirdClientOptions): string | undefined {
  if (options.baseUrl) return options.baseUrl;
  const region =
    options.region ??
    (options.apiKey ? regionFromApiKey(options.apiKey) : undefined);
  if (!region) {
    if (!options.apiKey) return undefined;
    throw new Error(
      "Unable to determine region: API key is not in the expected " +
        "bk_{region}_{token} or bm_{region}_{token} format. Pass an explicit `region` or `baseUrl`.",
    );
  }
  return options.clientCertificate ? mtlsBaseUrlForRegion(region) : baseUrlForRegion(region);
}

// The raw escape hatch accepts caller-supplied paths. Require an absolute path
// segment (not an authority-relative URL) and assert the final origin before
// attaching SDK auth headers.
function resolveRawRequestUrl(baseUrl: string, path: string): URL {
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new TypeError(
      "bird.request path must be an absolute path starting with a single `/`",
    );
  }
  const base = new URL(baseUrl);
  const url = new URL(baseUrl + path);
  if (url.origin !== base.origin) {
    throw new TypeError(
      "bird.request path must stay on the configured Bird API origin",
    );
  }
  return url;
}

/**
 * The Bird API client. Construct it with an API key. The region comes from the
 * key's prefix (`bk_{region}_…` or `bm_{region}_…`). Pass `baseUrl` or `region` to override it.
 *
 * @example Construct and send
 * const bird = new BirdClient({ apiKey: process.env.BIRD_API_KEY! });
 * const msg = await bird.email.send({
 *   from: "hello@acme.com",
 *   to: ["customer@example.com"],
 *   subject: "Welcome aboard",
 *   html: "<h1>Hi there 👋</h1>",
 * });
 * console.log(msg.id);
 *
 * @example Set channel defaults once; a per-send value always wins
 * const bird = new BirdClient({
 *   apiKey: process.env.BIRD_API_KEY!,
 *   email: { from: "hello@acme.com", category: "transactional" },
 * });
 * // `from` and `category` are filled from the defaults; both stay optional in `send`.
 * await bird.email.send({ to: ["customer@example.com"], subject: "Hi", html: "<p>hi</p>" });
 *
 * @example All client options
 * const bird = new BirdClient({
 *   apiKey: process.env.BIRD_API_KEY!,
 *   region: "eu1", // optional; overrides the region from the key prefix
 *   baseUrl: "http://localhost:8080", // optional; overrides region (local or self-hosted)
 *   timeout: 60_000, // per-attempt timeout in ms (default 60_000)
 *   maxRetries: 2, // retry budget for transient failures (default 2)
 * });
 */
export class BirdClient<const O extends BirdClientOptions = BirdClientOptions> {
  protected readonly core: BirdHTTPClient;

  // The generated hey-api client, configured with this instance's base URL,
  // auth, and fetch. Resources call the generated SDK functions through it.
  readonly #client: Client;
  readonly #baseUrl: string | undefined;
  readonly #missingAuth?: string;
  readonly #fetch: typeof fetch;
  readonly #headers: Record<string, string>;

  /** Email channel: `bird.email.send(...)`, `.get(...)`, `.list(...)`. */
  readonly email: EmailResource<EmailDefaultsOf<O>>;

  readonly amb: AmbResource;
  readonly esim: EsimResource;

  /** SMS channel: `bird.sms.send(...)`, `.get(...)`, `.list(...)`. */
  readonly sms: SmsResource;

  readonly smsTemplates: SmsTemplatesResource;

  /** SMS suppressions: `bird.smsSuppressions.list(...)`, `.add(...)`, `.remove(...)`. */
  readonly smsSuppressions: SmsSuppressionsResource;

  /** SMS keyword rules: `bird.smsKeywordRules.list(...)`, `.create(...)`, … */
  readonly smsKeywordRules: SmsKeywordRulesResource;

  /** WhatsApp channel: `bird.whatsapp.send(...)`, `.get(...)`, `.list(...)`, `.listEvents(...)`. */
  readonly whatsapp: WhatsappResource;

  readonly voice: VoiceResource;

  /** Verify: `bird.verify.verifications.create(...)`, `.check(...)`. */
  readonly verify: VerifyResource;

  /** Contacts: `bird.contacts.create(...)`, `.list(...)`, `.get(...)`, `.batch(...)`, … */
  readonly contacts: ContactsResource;

  /** Preferences: `bird.preferences.list(...)`, `.get(...)`, `.create(...)`, `.delete(...)`. */
  readonly preferences: PreferencesResource;
  /** Labels: `bird.labels.list()`, `.get(...)`, `.create(...)`, `.update(...)`, `.delete(...)`. */
  readonly labels: LabelsResource;

  /** Broadcasts: `bird.broadcasts.create(...)`, `.send(...)`, `.list(...)`, … */
  readonly broadcasts: BroadcastsResource;
  readonly assets: AssetsResource;

  /** Read the current workspace with `bird.workspace.get()`, its rate limits with `bird.workspace.rateLimits.list()` and its quotas with `bird.workspace.quotas.list()`. */
  readonly workspace: WorkspaceResource;
  readonly organization: OrganizationResource;

  /** Audiences: `bird.audiences.create(...)`, `.list(...)`, `.addContacts(...)`, … */
  readonly audiences: AudiencesResource;

  /** Contact properties: `bird.contactProperties.create(...)`, `.list(...)`, `.archive(...)`, … */
  readonly contactProperties: ContactPropertiesResource;

  /** Sending domains: `bird.domains.create(...)`, `.list(...)`, `.verify(...)`, … */
  readonly domains: DomainsResource;

  readonly suppressions: SuppressionsResource;

  /** Recipient intelligence: `bird.lookup.email(...)`, `.phoneNumber(...)`. Every answer is billed. */
  readonly lookup: LookupResource;

  /** Numbers: `bird.numbers.available.list(...)`, `.orders.create(...)`, `.list(...)`, `.release(...)`. */
  readonly numbers: NumbersResource;

  readonly complianceRequirements: ComplianceRequirementsResource;
  readonly complianceSubmissions: ComplianceSubmissionsResource;
  readonly complianceAttachments: ComplianceAttachmentsResource;
  readonly complianceIdentities: ComplianceIdentitiesResource;
  readonly billingWallets: BillingWalletsResource;
  readonly billingRates: BillingRatesResource;
  readonly smsSenderRegistrations: SmsSenderRegistrationsResource;
  readonly smsSenderRequirements: SmsSenderRequirementsResource;
  readonly smsSenders: SmsSendersResource;
  readonly complianceDocumentTemplates: ComplianceDocumentTemplatesResource;

  /** Webhooks: `bird.webhooks.unwrap(payload, headers)` verifies an inbound delivery. */
  readonly webhooks: WebhooksResource;

  /** Direct-callback OAuth host allowlist: `bird.webhookCallbacks.oauthHosts.*`. */
  readonly webhookCallbacks: WebhookCallbacksResource;

  /** Realtime: `bird.realtime.publish(...)`, `.channels.list(...)`, `.members.disconnect(...)`, … */
  readonly realtime: RealtimeResource;

  constructor(options: O) {
    const opts: BirdClientOptions = options; // widen for safe optional access
    if (!opts.apiKey && !opts.webhooks?.secret) {
      throw new BirdError(
        "Configure `apiKey` for API calls, or `webhooks: { secret }` for a receiver-only client.",
      );
    }
    if (!opts.apiKey) {
      this.#missingAuth =
        "This client has no API key (webhook verification only); pass `apiKey` to call the API.";
    }
    if (opts.clientCertificate) checkClientCertificate(opts.clientCertificate, opts.fetch);
    this.#baseUrl = resolveBaseUrl(opts);
    this.#headers = {
      ...withoutCallerHeaders(opts.defaultHeaders),
      ...(opts.apiKey ? { Authorization: `Bearer ${opts.apiKey}` } : {}),
      "User-Agent": `bird-sdk-js/${__SDK_VERSION__}`,
      // Bird-* client-identity headers attribute the SDK surface. The User-Agent
      // does not. These headers are edge-safe, so they omit OS, architecture, and
      // runtime values that require Node globals; they include only surface and version.
      "Bird-Surface": "sdk-js",
      "Bird-Version": __SDK_VERSION__,
    };
    const caller = detectCallerInfo();
    if (caller.name) {
      this.#headers["Bird-Caller"] = caller.name;
      this.#headers["Bird-Caller-Source"] = caller.source;
      this.#headers["Bird-Caller-Execution"] = caller.execution;
    }
    const rawFetch = opts.clientCertificate
      ? certificateFetch(opts.clientCertificate)
      : (opts.fetch ?? fetch);
    const disabled =
      new Headers(opts.defaultHeaders).get("Bird-Enrichment") === "0";
    this.#fetch = Object.assign(
      (
        input: Parameters<typeof fetch>[0],
        init?: Parameters<typeof fetch>[1],
      ) => {
        const url = input instanceof Request ? input.url : String(input);
        if (
          this.#baseUrl === undefined ||
          new URL(url).origin !== new URL(this.#baseUrl).origin
        )
          return rawFetch(input, init);
        const headers = new Headers(
          init?.headers ??
            (input instanceof Request ? input.headers : undefined),
        );
        for (const key of [
          "Bird-Caller",
          "Bird-Caller-Source",
          "Bird-Caller-Execution",
        ]) {
          const value = this.#headers[key];
          if (value) headers.set(key, value);
          else headers.delete(key);
        }
        if (
          disabled ||
          clientEnrichmentDisabled() ||
          headers.get("Bird-Enrichment") === "0"
        ) {
          headers.set("Bird-Enrichment", "0");
          for (const key of [
            "Bird-Caller",
            "Bird-Caller-Source",
            "Bird-Caller-Execution",
            "Bird-Model",
            "Bird-Model-Source",
          ])
            headers.delete(key);
        } else {
          const declared = headers.has("Bird-Model");
          const model = declared
            ? normalizeModel(headers.get("Bird-Model") ?? "")
            : caller.model;
          headers.delete("Bird-Model");
          headers.delete("Bird-Model-Source");
          if (model) {
            headers.set("Bird-Model", model);
            headers.set(
              "Bird-Model-Source",
              declared ? "declared" : caller.modelSource,
            );
          }
        }
        return input instanceof Request
          ? rawFetch(new Request(input, { ...init, headers }))
          : rawFetch(input, { ...init, headers });
      },
      rawFetch,
    );
    this.#client = createClient(
      createConfig({
        baseUrl: this.#baseUrl,
        fetch: this.#fetch,
        headers: this.#headers,
        requestValidator: createRequestPresenceValidator(requiredNullableRules),
      }),
    );
    this.core = new BirdHTTPClient({
      timeout: opts.timeout ?? DEFAULT_TIMEOUT_MS,
      maxRetries: opts.maxRetries ?? DEFAULT_MAX_RETRIES,
      missingAuth: this.#missingAuth,
      credentials: {
        RealtimeKey: {
          header: "X-Realtime-Key",
          value: opts.realtime?.key,
          how: "Set `realtime: { key, secret }` on the client.",
        },
        RealtimeSecret: {
          header: "X-Realtime-Secret",
          value: opts.realtime?.secret,
          how: "Set `realtime: { key, secret }` on the client.",
        },
      },
    });
    // The runtime value is the configured defaults (or undefined); the precise
    // conditional type can't be reproved from the widened access, so assert it.
    this.email = new EmailResource<EmailDefaultsOf<O>>(
      this.core,
      this.#client,
      opts.email as EmailDefaultsOf<O>,
    );
    this.amb = new AmbResource(this.core, this.#client);
    this.esim = new EsimResource(this.core, this.#client);
    this.sms = new SmsResource(this.core, this.#client);
    this.smsTemplates = new SmsTemplatesResource(this.core, this.#client);
    this.smsSuppressions = new SmsSuppressionsResource(this.core, this.#client);
    this.smsKeywordRules = new SmsKeywordRulesResource(this.core, this.#client);
    this.whatsapp = new WhatsappResource(this.core, this.#client);
    this.voice = new VoiceResource(this.core, this.#client);
    this.verify = new VerifyResource(this.core, this.#client);
    this.contacts = new ContactsResource(this.core, this.#client);
    this.assets = new AssetsResource(this.core, this.#client);
    this.preferences = new PreferencesResource(this.core, this.#client);
    this.labels = new LabelsResource(this.core, this.#client);
    this.broadcasts = new BroadcastsResource(
      this.core,
      this.#client,
      opts.email as EmailDefaultsOf<O>,
    );
    this.workspace = new WorkspaceResource(this.core, this.#client);
    this.organization = new OrganizationResource(this.core, this.#client);
    this.audiences = new AudiencesResource(this.core, this.#client);
    this.contactProperties = new ContactPropertiesResource(
      this.core,
      this.#client,
    );
    this.domains = new DomainsResource(this.core, this.#client);
    this.suppressions = new SuppressionsResource(this.core, this.#client);
    this.lookup = new LookupResource(this.core, this.#client);
    this.numbers = new NumbersResource(this.core, this.#client);
    this.complianceRequirements = new ComplianceRequirementsResource(
      this.core,
      this.#client,
    );
    this.complianceSubmissions = new ComplianceSubmissionsResource(
      this.core,
      this.#client,
    );
    this.complianceAttachments = new ComplianceAttachmentsResource(
      this.core,
      this.#client,
    );
    this.complianceIdentities = new ComplianceIdentitiesResource(
      this.core,
      this.#client,
    );
    this.smsSenders = new SmsSendersResource(this.core, this.#client);
    this.smsSenderRequirements = new SmsSenderRequirementsResource(
      this.core,
      this.#client,
    );
    this.smsSenderRegistrations = new SmsSenderRegistrationsResource(
      this.core,
      this.#client,
    );
    this.billingRates = new BillingRatesResource(this.core, this.#client);
    this.billingWallets = new BillingWalletsResource(this.core, this.#client);
    this.complianceDocumentTemplates = new ComplianceDocumentTemplatesResource(
      this.core,
      this.#client,
    );
    this.webhooks = new WebhooksResource(
      this.core,
      this.#client,
      opts.webhooks,
    );
    this.webhookCallbacks = new WebhookCallbacksResource(
      this.core,
      this.#client,
    );
    this.realtime = new RealtimeResource(
      this.core,
      this.#client,
      opts.realtime,
    );
  }

  /**
   * Escape hatch for endpoints the typed resources don't cover. Runs the full
   * lifecycle (auth, retries, idempotency, error mapping); you supply the
   * response type. Prefer a typed resource method where one exists.
   *
   * @throws {TypeError} if `req.path` does not start with exactly one `/` or
   *   resolves to a different origin than the configured Bird API base URL.
   *
   * @example Reach an endpoint outside the curated surface. Supply the response type
   * type Suppressions = { data: Array<{ recipient: string }> };
   * const suppressions = await bird.request<Suppressions>({ method: "GET", path: "/v1/email/suppressions" });
   * console.log(suppressions.data.length);
   */
  request<T = unknown>(
    req: BirdRequest,
    options?: RequestOptions,
  ): APIPromise<T> {
    if (this.#missingAuth || this.#baseUrl === undefined) {
      throw new BirdMissingApiKeyError(
        this.#missingAuth ??
          "This client has no API key (webhook verification only); pass `apiKey` to call the API.",
      );
    }
    const url = resolveRawRequestUrl(this.#baseUrl, req.path);
    return apiPromise(
      this.core.request<T>(
        (ctx) => this.#raw<T>(url, req, ctx, options?.headers),
        {
          method: req.method,
          idempotencyKey: options?.idempotencyKey,
          signal: options?.signal,
          timeout: options?.timeout,
          maxRetries: options?.maxRetries,
        },
      ),
    );
  }

  async #raw<T>(
    url: URL,
    req: BirdRequest,
    ctx: AttemptContext,
    extraHeaders?: Record<string, string>,
  ): Promise<FetchOutcome<T>> {
    url = new URL(url);
    if (req.query) {
      for (const [key, value] of Object.entries(req.query)) {
        if (value !== undefined) url.searchParams.set(key, String(value));
      }
    }
    // SDK-internal headers (auth, idempotency) win over caller-supplied ones.
    const headers = new Headers({
      ...withoutCallerHeaders(req.headers),
      ...withoutCallerHeaders(extraHeaders),
      ...this.#headers,
    });
    for (const supplied of [req.headers, extraHeaders]) {
      for (const [key, value] of Object.entries(supplied ?? {})) {
        if (
          ["bird-model", "bird-model-source", "bird-enrichment"].includes(
            key.toLowerCase(),
          )
        )
          headers.set(key, value);
      }
    }
    if (ctx.idempotencyKey) headers.set("Idempotency-Key", ctx.idempotencyKey);
    if (req.body !== undefined) headers.set("Content-Type", "application/json");

    const response = await this.#fetch(url, {
      method: req.method,
      headers,
      body: req.body !== undefined ? JSON.stringify(req.body) : undefined,
      signal: ctx.signal,
    });

    if (response.ok) {
      const data =
        response.status === 204
          ? undefined
          : await response.json().catch(() => undefined);
      // The caller supplies T, so the escape hatch asserts the raw JSON to that type.
      return { data: data as T, response };
    }
    const error = await response
      .clone()
      .json()
      .catch(() => undefined);
    return { error, response };
  }
}
