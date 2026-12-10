<!-- The hero is served from bird.com so npm and GitHub load the same file. Keep assets/readme-hero-*.png: README pages of earlier releases load them from the mirror's main branch. -->
<a href="https://bird.com/docs/guides/realtime/overview">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://bird.com/images/sdks/readme-hero/realtime-dark.png">
    <img alt="Live events in the browser: a Bird Realtime code sample that subscribes to the orders channel and logs each order-updated event" src="https://bird.com/images/sdks/readme-hero/realtime-light.png" width="100%">
  </picture>
</a>

<p align="center">
  <a href="https://bird.com/docs/get-started/send-your-first-realtime-event"><b>Quickstart</b></a> ·
  <a href="https://bird.com/docs/guides/realtime/overview"><b>Realtime docs</b></a> ·
  <a href="https://bird.com/docs/guides/realtime/publishing-events"><b>Publish from your server</b></a>
</p>

<p align="center">
  Guides:
  <a href="https://bird.com/docs/guides/realtime/public-channels">Public channels</a> ·
  <a href="https://bird.com/docs/guides/realtime/private-channels">Private channels</a> ·
  <a href="https://bird.com/docs/guides/realtime/presence-channels">Presence</a> ·
  <a href="https://bird.com/docs/guides/realtime/encrypted-channels">Encrypted channels</a> ·
  <a href="https://bird.com/docs/guides/realtime/client-events">Client events</a> ·
  <a href="https://bird.com/docs/guides/realtime/connection-lifecycle">Connection lifecycle</a>
</p>

# @messagebird/realtime

The official Bird Realtime client for the browser. Subscribe to public, private, presence, and encrypted channels and receive the events your server publishes over one WebSocket. The client reconnects with backoff and resubscribes with fresh authorization on its own, has no runtime dependencies, and ships as tree-shakeable ESM.

> For server-side messaging, resource management, webhook verification, and publishing Realtime events, use [`@messagebird/sdk`](https://www.npmjs.com/package/@messagebird/sdk).

Runs in browsers.

## Install

```sh
npm install @messagebird/realtime
# or: pnpm add @messagebird/realtime
# or: yarn add @messagebird/realtime
# or: bun add @messagebird/realtime
```

## Quickstart

Browsable example: [`examples/quickstart-realtime.ts`](https://github.com/messagebird/bird-sdk-typescript/blob/main/packages/realtime/examples/quickstart-realtime.ts)

```ts
import { BirdRealtime } from "@messagebird/realtime";

const bird = new BirdRealtime({
  appKey: "your-app-key",
  region: "us1", // us1 | eu1 (picks the edge automatically)
});

const channel = bird.subscribe("orders");
channel.bind<{ id: number }>("order-updated", (data) => {
  console.log("order changed", data.id);
});

// Connection lifecycle
bird.connection.bind<{ previous: string; current: string }>("state_change", ({ previous, current }) => {
  console.log(`connection: ${previous} → ${current}`);
});
```

### Private and presence channels

Private (`private-…`) and presence (`presence-…`) channels are authorized by your backend. The client POSTs `{ connection_id, channel_name }` to your auth endpoint (same-origin by default; see `allowCrossOriginAuth`); your server signs it with the app secret and returns `{ auth, member_data? }`.

```ts
import type { Member } from "@messagebird/realtime";

const bird = new BirdRealtime({
  appKey: "your-app-key",
  region: "us1",
  authEndpoint: "/bird/auth", // your backend
});

// `subscribe` is typed by the name prefix, so presence members need no cast.
const room = bird.subscribe("presence-room-1");
room.bind("bird:subscription_succeeded", () => {
  console.log("me:", room.myId, "members:", [...room.members.values()]);
});
room.bind<Member>("bird:member_added", (member) => console.log("joined", member.member_id));
```

Server subscription rejections (bad signature, capacity) arrive on the connection rather than the channel because the server protocol does not include a channel name on these errors. Bind `bird.connection.bind("error", …)` to observe them; an authorizer failure emits `bird:subscription_error` on the channel.

### Encrypted channels

`private-encrypted-…` channels carry end-to-end encrypted payloads: your server configures `encryptionMasterKey` on `@messagebird/sdk` (shared between your publisher and auth endpoint) to seal events and authorize encrypted subscriptions, and this client unseals them with the derived per-channel `shared_secret` your auth endpoint returns from `authorizeChannel` (see [Encrypted channels](https://bird.com/docs/guides/realtime/encrypted-channels)). The cipher ships as a separate entry point so the default bundle stays free of it:

```ts
import { BirdRealtime } from "@messagebird/realtime";
import { encryption } from "@messagebird/realtime/encrypted";

const bird = new BirdRealtime({
  appKey: "your-app-key",
  region: "us1",
  authEndpoint: "/bird/auth",
  encryption,
});

const orders = bird.subscribe("private-encrypted-orders");
orders.bind("order.updated", (data) => console.log(data)); // decrypted
```

Bindings receive plaintext. Subscribing without the `encryption` option throws rather than delivering ciphertext; an event that cannot be decrypted (even after re-authorizing once to pick up a rotated key) is dropped and reported as `bird:decryption_error` on the channel. `trigger()` throws on encrypted channels because client events are not supported there.

### Signing in a member

`signin()` tells the edge who this connection belongs to, which is what lets the events API address a member and the disconnect API terminate them. The client POSTs `{ connection_id }` to `memberAuthEndpoint`; your server returns `{ auth, member_data }`, where `member_data` is the JSON string it signed.

```ts
const bird = new BirdRealtime({
  appKey: "your-app-key",
  region: "us1",
  memberAuthEndpoint: "/bird/auth/member", // your backend
});

const member = await bird.signin();
console.log("signed in as", member.member_id);

// 4009: the API terminated this member, or the connection was not authorized in time.
// The reason in `message` tells the two apart.
bird.connection.bind<{ code?: number | null; message?: string }>("error", (e) => {
  if (e.code === 4009) console.warn(e.message);
});

// A re-signin after a reconnect failed: still connected, but no identity.
bird.connection.bind<{ message: string }>("signin_error", (e) => console.warn(e.message));
```

The identity lives on the connection, so it is dropped when the connection drops and re-established on the next one. Call `signin()` once. The re-signin has no promise to reject, which is what `signin_error` is for; it is a separate event from `error` so a failing member endpoint cannot disturb channel subscriptions.

### Events addressed to a member

Your server can send an event to a member rather than to a channel, reaching every connection that member holds. Once `signin()` succeeds the client subscribes to the member's reserved channel automatically; bind on `bird.member`:

```ts
await bird.signin();

bird.member.bind("order.shipped", (data) => {
  console.log("your order moved", data);
});
```

Delivery is tied to the identity, not to the page: after a reconnect the client signs in again and resubscribes, and while a connection has no identity nothing arrives. Publish with [`bird.realtime.members.send(...)`](https://bird.com/docs/api/reference/send-realtime-app-member-event) from the server SDK.

### Watchlist events

On apps with the `watchlist_events` setting, a signed-in identity whose `member_data` carries a `watchlist` array of member ids is told when those members come online (their first connection signs in) or go offline (their last one leaves). The current status of the whole list arrives right after signin; bind on `bird.member.watchlist`:

```ts
await bird.signin(); // member_data included: {"member_id":"u_1","watchlist":["u_2","u_3"]}

bird.member.watchlist.bind("online", (memberIds) => console.log("online:", memberIds));
bird.member.watchlist.bind("offline", (memberIds) => console.log("offline:", memberIds));
```

The watchlist is part of the signed identity, so your member auth endpoint decides who a member may watch, and re-signing in with a different list is how it changes.

### Client events

On a subscribed private/presence channel you can trigger `client-` events:

```ts
room.trigger("client-typing", { member_id: "42" });
```

### Errors

Everything the SDK throws extends `BirdRealtimeError`; the default authorizer's failures are `RealtimeAuthError` with `endpoint` and `status`.

## Design

- **Modern and tiny.** TypeScript-first, ESM, built-in `WebSocket` and `fetch`, no runtime dependencies, tree-shakeable.
- **Automatic reconnect** with exponential backoff and jitter, and channels re-subscribe transparently (with fresh auth) on reconnect.
- **TLS always** for non-loopback hosts; `allowInsecure` is honored only for `localhost` development.

## Channels and events

| Name prefix | Type     | Authorized |
| ----------- | -------- | ---------- |
| _(none)_    | public   | no         |
| `private-`  | private  | yes        |
| `presence-` | presence | yes        |

`signin()` adds a fourth authorized surface: it signs `<connection_id>::member::<member_data>` rather than a channel name, so a presence auth response can never be replayed as a signin.

Lifecycle events you can bind to: `bird:subscription_succeeded`, `bird:subscription_error` (authorizer failures), `bird:connection_count`, and (presence) `bird:member_added` / `bird:member_removed`.

## License

MIT
