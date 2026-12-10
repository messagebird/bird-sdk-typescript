# Changelog

## 0.4.2

- Update the README header image to the new Bird design.

## 0.4.1

- The npm README now opens with an overview, a Quickstart link, Realtime guides and install commands, and types its connection and sign-in error handlers for strict TypeScript.

## 0.4.0

- Add end-to-end encrypted channels: subscribe to `private-encrypted-` channels by passing the cipher from the new `@messagebird/realtime/encrypted` entry point as the `encryption` option; an event that cannot be decrypted is dropped and reported as `bird:decryption_error`.
- Add `member.watchlist`: bind `online` and `offline` to hear when the members on the signed-in identity's watchlist connect or disconnect, on apps with the `watchlist_events` setting.

## 0.3.0

- Deliver events addressed to a member. Once `signin()` succeeds the client subscribes to the member's reserved channel and surfaces those events on `bird.member`, so an event sent with `realtime.members.send` reaches every connection that member holds. The subscription follows the identity: it is established on each signin, including the automatic one after a reconnect, and dropped with the connection. Protocol frames never reach the emitter, and a different member's events never do either.

## 0.2.1

- Point the package repository and issue URLs at the renamed bird-sdk-typescript mirror.

## 0.2.0

- Add `signin()`, which identifies a connection's member so the events API can address it and the disconnect API can terminate it. The default authorizer POSTs `connection_id` to `memberAuthEndpoint` (`/bird/auth/member`), the identity is re-established on every reconnect, a connection terminated through the API surfaces close code 4009 on `connection.bind("error", ...)`, and a re-signin that fails after a reconnect (which has no promise to reject) is reported on `connection.bind("signin_error", ...)`.

## 0.1.0

- Initial draft of the Bird Realtime browser client: connect, subscribe (public / private- / presence- channels), bind events, client events, automatic reconnect with re-subscription — speaking the Bird wire dialect (connection_id, member_data auth, member_id/member_info presence members, bird:connection_count)
- Reconnect-lifecycle hardening: one socket per open, channels reset on drop, stale-auth subscribes dropped, idempotent subscribe that a server rejection cannot wedge, loud failure on a handshake without connection_id
