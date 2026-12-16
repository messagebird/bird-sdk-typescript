<!-- The hero is served from bird.com so npm and GitHub load the same file. Keep assets/readme-hero-*.png: README pages of earlier releases load them from the mirror's main branch. -->
<a href="https://bird.com/docs/sdks/typescript">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://bird.com/images/sdks/readme-hero/sdk-dark.png">
    <img alt="Send email, SMS, and WhatsApp from TypeScript: a Bird SDK code sample that sends an email and prints its ID with the status accepted" src="https://bird.com/images/sdks/readme-hero/sdk-light.png" width="100%">
  </picture>
</a>

<p align="center">
  <a href="https://bird.com/docs/get-started/quickstarts/typescript/email"><b>Quickstart</b></a> ·
  <a href="https://bird.com/docs/sdks/typescript"><b>SDK docs</b></a> ·
  <a href="https://bird.com/docs/api"><b>API reference</b></a>
</p>

<p align="center">
  Framework guides:
  <a href="https://bird.com/docs/get-started/quickstarts/typescript/next-js/email">Next.js</a> ·
  <a href="https://bird.com/docs/get-started/quickstarts/typescript/remix/email">Remix</a> ·
  <a href="https://bird.com/docs/get-started/quickstarts/typescript/nuxt/email">Nuxt</a> ·
  <a href="https://bird.com/docs/get-started/quickstarts/typescript/sveltekit/email">SvelteKit</a> ·
  <a href="https://bird.com/docs/get-started/quickstarts/typescript/express/email">Express</a> ·
  <a href="https://bird.com/docs/get-started/quickstarts/typescript/hono/email">Hono</a> ·
  <a href="https://bird.com/docs/get-started/quickstarts/typescript/bun/email">Bun</a> ·
  <a href="https://bird.com/docs/get-started/quickstarts/typescript/astro/email">Astro</a>
</p>

# @messagebird/sdk

The official TypeScript SDK for the [Bird](https://bird.com) API. Send email, SMS, and WhatsApp, reply to customers in Apple Messages for Business, place voice calls, verify customers, look up phone numbers, and publish Realtime events from one typed client. Requests and responses are typed from Bird's public API, and failures throw errors you narrow with `instanceof`. Automatic retries reuse one [idempotency key](https://bird.com/docs/guides/idempotency), so a retried send is accepted only once. The SDK runs on Node.js, Bun, Deno, and edge runtimes; the examples below read the API key from `process.env`, so on a runtime without it, pass the key from your platform's secret binding.

## Requirements

- **Node.js 20.3+**, Bun, or a modern edge runtime (Cloudflare Workers, Vercel Edge, Deno). The SDK uses only web-standard APIs (`fetch`, `AbortSignal`, Web Crypto). Only the Node.js-only `clientCertificate` option loads Node built-ins and the optional `undici` dependency.
- **ESM package.** `import` works everywhere. `require("@messagebird/sdk")` also works on Node 20.19+ (via `require(esm)`); on older runtimes, load it with `await import("@messagebird/sdk")`.

## Install

```sh
npm install @messagebird/sdk
# or: pnpm add @messagebird/sdk
# or: yarn add @messagebird/sdk
# or: bun add @messagebird/sdk
```

> This repository is a read-only release mirror tracking tagged releases. Code generation runs upstream, so `pnpm generate` does not run from a clone here. See the [contribution guide](https://github.com/messagebird/bird-sdk-typescript/blob/main/CONTRIBUTING.md).

## Quickstart

<!-- bird:snippet quickstart-email -->

```ts
import { BirdClient } from "@messagebird/sdk";

const bird = new BirdClient({ apiKey: process.env.BIRD_API_KEY! });

const msg = await bird.email.send({
  from: { email: "onboarding@messagebird.dev", name: "Bird" },
  to: ["delivered@messagebird.dev"],
  subject: "Hello from Bird",
  html: "<p>My first Bird email.</p>",
});

console.log(msg.id, msg.status);
```

The region is inferred from the API key prefix (`bk_{region}_…` or `bm_{region}_…`). For a local or self-hosted server, pass `baseUrl` (which overrides region resolution).

## Client defaults

Set channel defaults and the webhook secret once at construction. Defaulted fields become optional on each call (the per-call value wins), enforced by the types.

```ts
const bird = new BirdClient({
  apiKey: process.env.BIRD_API_KEY!,
  email: { from: "hello@example.com" }, // now optional in email.send
  webhooks: { secret: process.env.BIRD_WEBHOOK_SECRET! },
});

await bird.email.send({
  to: ["customer@example.com"],
  subject: "Hi",
  html: "…",
});
```

## Email

```ts
await bird.email.send({ from, to, subject, html }); // resolves when accepted (202)
await bird.email.get(messageId); // aggregate delivery status

// `await` yields the first page; `for await` walks every message across pages.
for await (const message of bird.email.list()) {
  console.log(message.id);
}
```

## WhatsApp

```ts
await bird.whatsapp.send({ to, template }); // resolves when accepted (202); `from` is required except for a Bird-managed template
await bird.whatsapp.get(messageId); // delivery status + failure detail

// `await` yields the first page; `for await` walks every message across pages.
for await (const message of bird.whatsapp.list()) {
  console.log(message.id);
}

const { data } = await bird.whatsapp.listEvents(messageId); // full lifecycle timeline, not paginated
```

## Lookup

Every answer is billed. A phone number lookup bills once for the base answer plus once per **delivered** property; an email lookup bills once per answered address. Nothing is billed for a failed lookup, and nothing is billed for a property that came back unanswered, so read `status` before you read a value.

```ts
const number = await bird.lookup.phoneNumber({ phone_number, type: ["score"] });
number.line_type; // base answer: always present, always billed
number.country_code; // absent (undefined) for a number in no single country, such as a non-geographic range
if (number.score?.status === "ok") number.score.value; // only `ok` carries a value, and only `ok` is billed

const address = await bird.lookup.email({ email });
address.result; // valid | neutral | risky | undeliverable | typo: an open vocabulary
address.delivery_confidence; // 0-100, always present: the safe fallback for a verdict you don't know
```

Pass an `Idempotency-Key` so a retry replays the stored answer instead of buying a second one.

## Webhooks

`unwrap` verifies a delivery's Standard Webhooks signature and returns a typed, discriminated event. **Pass the raw request body**, never the parsed JSON. Set the signing secret once via `webhooks: { secret }` on the client (or pass `{ secret }` per call).

```ts
const event = bird.webhooks.unwrap(rawBody, request.headers);
switch (event.type) {
  case "email.delivered":
    console.log(event.data.email_id, event.data.recipient); // narrowed by event.type
    break;
  default: // unknown future events land here (forward-compatible)
}
```

Manage the endpoints themselves on the same resource: `create` returns the signing secret once (it can only be rotated afterwards), and `list`, `get`, `update`, `delete`, `test`, `attempts`, `replay`, and `rotateSecret` cover the rest.

```ts
const endpoint = await bird.webhooks.create({
  url: "https://example.com/hooks/bird",
  events: ["email.delivered", "email.bounced"],
});
// endpoint.secret is shown only once: save it to your secret store, never to logs.
console.log(endpoint.id);
```

## Errors

Methods **throw** on failure with a typed error hierarchy you narrow with `instanceof`:

<!-- bird:snippet email.errors -->

```ts
import { BirdRateLimitError, BirdValidationError, BirdAPIError } from "@messagebird/sdk";

try {
  await bird.email.send({
    from: { email: "onboarding@messagebird.dev", name: "Bird" },
    to: ["delivered@messagebird.dev"],
    subject: "Hello from Bird",
    html: "<p>My first Bird email.</p>",
  });
} catch (err) {
  if (err instanceof BirdRateLimitError) console.log(`rate limited; retry in ${err.retryAfter}s`);
  else if (err instanceof BirdValidationError) console.error(err.details);
  else if (err instanceof BirdAPIError) console.error(err.code, err.requestId);
  else throw err;
}
```

Every API error carries `statusCode`, `requestId`, and `type`. When the Bird API sent the error, it also carries a readable `message`, a stable `code` such as `E01001`, and a `docUrl` to that code's page, which says what went wrong and what to do. Every code is listed at [bird.com/docs/api/errors](https://bird.com/docs/api/errors). When a response has no code or docs link, such as one from a proxy, `code` is `"unknown"` and `docUrl` is empty. The core retries safely on `429`/`5xx`/network failures (mutations reuse one idempotency key across attempts).

If `Retry-After` asks the client to wait more than 60 seconds, the SDK throws the API error immediately. Read `BirdAPIError.retryAfter` for the minimum wait in seconds before trying again, including after a 429 or 503. A missing or invalid header leaves it `undefined`.

Prefer to branch on a value instead of catching? Use `.safe()`:

<!-- bird:snippet email.safe -->

```ts
const { data, error } = await bird.email
  .send({
    from: { email: "onboarding@messagebird.dev", name: "Bird" },
    to: ["delivered@messagebird.dev"],
    subject: "Hello from Bird",
    html: "<p>My first Bird email.</p>",
  })
  .safe();
if (error) console.error(error.message);
else console.log(data.id);
```

And `.withResponse()` exposes transport metadata (status, headers, request id) on success:

```ts
const { data, response } = await bird.email.list().withResponse();
response.headers.get("ratelimit"); // for example, "api_list";r=842;t=35, see bird.com/docs/guides/rate-limits
```

## Escape hatch

For endpoints the typed resources don't cover yet, `request<T>()` runs the full lifecycle (auth, retries, idempotency, error mapping), and you supply the response type:

```ts
const received = await bird.request<InboundMessageList>({
  method: "GET",
  path: "/v1/email/inbound-messages",
});
```

## Configuration

```ts
new BirdClient({
  apiKey: "bk_eu1_…",
  region: "eu1", // override the key-prefix region
  baseUrl: "http://localhost:8080", // override entirely (local/self-hosted)
  timeout: 60_000, // per-attempt timeout (ms)
  maxRetries: 2,
  fetch: customFetch, // proxying, edge adapters, testing
  defaultHeaders: { "X-My-Header": "…" },
});
```

On Node.js, `clientCertificate: { cert: "client.pem", key: "client.key" }` presents a client certificate on every request and, unless `baseUrl` is set, sends requests to the region's mTLS endpoint. It needs the optional `undici` dependency and cannot be combined with `fetch`.

## Apple Messages quickstart

Use `bird.amb.send` to reply to an open, customer-initiated conversation as a configured, connected business account. Set `BIRD_API_KEY` and `AMB_CONVERSATION_ID`, then run the [Apple Messages example](https://github.com/messagebird/bird-sdk-typescript/blob/main/packages/sdk/examples/quickstart-amb.ts). The key needs `amb:read`, `amb:write`, and `amb_management:read`.

The example sends a real reply. Verify the recipient and content before running it. `accepted` means queued; `sent` means Apple gateway acceptance, not device delivery or a read receipt. Request authentication in a conversation with `bird.amb.conversations.requestAuthentication` and read the result with `getAuthentication`, or request Apple Pay with `requestPayment` and inspect outcomes with `listPayments`. Invitation requests are not part of this public channel release.

## Client enrichment

Requests can include caller provenance and **configured model (self-reported)** for matched Claude Code and Gemini environments. Only known public model IDs/aliases or `other` are sent. Set `BIRD_CLIENT_ENRICHMENT=0` to opt out; `DO_NOT_TRACK` and `BIRD_TELEMETRY=0` also disable enrichment. Existing header options accept a per-request `Bird-Model` declaration or `Bird-Enrichment: 0` opt-out; model declarations are normalized before sending.

## Media library

Browse assets, organize folders, and inspect permitted references with the media-library resources. Upload files through the [HTTP API or CLI](https://bird.com/docs/guides/media-library), then use their IDs with the SDK. Deleting a library entry leaves its public URL serving.

See the [media-library example](https://github.com/messagebird/bird-sdk-typescript/blob/main/packages/sdk/examples/quickstart-media-library.ts).

## Flash Call

Flash Call verifies a phone number from the incoming caller number. Bird enables it per organization. Read Flash settings first, create one call, then check the recipient's digits. Preserve leading zeroes and keep the verification ID to recover a lost check response. Flash Call does not automatically switch to SMS or another passcode channel.

See [the Flash Call guide](https://bird.com/docs/guides/verify/flash-calls) for access, destination selection, spending limits, and the create/check flow.

Use strings for correlation IDs in `metadata`. JavaScript numbers cannot represent every integer above `Number.MAX_SAFE_INTEGER` (`9007199254740991`); converting an already rounded number to a string does not recover its original value. The API preserves the JSON number it receives, while SDK responses follow JavaScript's normal JSON number decoding.

Run the [Flash Call example](https://github.com/messagebird/bird-sdk-typescript/blob/main/packages/sdk/examples/quickstart-verify-flash-call.ts) with `BIRD_API_KEY`, `BIRD_FLASH_PHONE` set to your own test number, and `BIRD_FLASH_IDEMPOTENCY_KEY` set to a unique key for this call. Retain that key and the time of the first creation request. Reuse the key with the same phone number only within three hours of that first request. Later retries or lost responses do not restart the window. After that deadline, even the same key can place another billable call: reconcile the original outcome by recipient and creation time before creating another call. Use a new key only for a deliberately requested new call. Run it again within the verification window with `BIRD_FLASH_CODE` set to the received caller number or suffix.
