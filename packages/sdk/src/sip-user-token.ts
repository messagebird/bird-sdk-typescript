import { BirdError } from "./errors.js";

export interface SipUserTokenParams {
  /** The trunk signing key's secret: 43 characters of unpadded base64url. Keep it on your backend. */
  secret: string;
  /** The signing key's `key_number`. */
  keyNumber: number;
  /** The trunk's SIP domain, e.g. `01kxp5bb9qf878642atrf0xy5r.trunk.eu1.sip.bird.com`. */
  trunkDomain: string;
  /**
   * The SIP user's external ID. Bird creates the SIP user on its first registration.
   * It is signed in lowercase, so IDs that differ only by case are one SIP user:
   * name it in lowercase everywhere else, such as in routing data.
   */
  externalId: string;
  /** From 300 (5 minutes) to 604800 (7 days). Defaults to 3600. */
  lifetimeSeconds?: number;
}

/** What a browser or app connects to the WebRTC edge with: return it to the client as JSON. */
export interface SipUserCredential {
  wsUrl: string;
  sipUri: string;
  authId: string;
  password: string;
  expiresAt: string;
}

const BASE32 = "abcdefghijklmnopqrstuvwxyz234567";

/**
 * Signs a SIP user token credential for a browser or app. It is pure crypto —
 * no request is sent — so sign as many as you like. Sign only for an end user
 * your backend has authenticated, with the external ID taken from your own
 * session: anyone holding the secret can sign for any external ID.
 *
 * ```ts
 * const credential = await signSipUserToken({
 *   secret: process.env.BIRD_SIP_SIGNING_KEY_SECRET!,
 *   keyNumber: 1,
 *   trunkDomain: "01kxp5bb9qf878642atrf0xy5r.trunk.eu1.sip.bird.com",
 *   externalId: "agent-1042",
 *   lifetimeSeconds: 3600,
 * });
 * // → { wsUrl, sipUri, authId, password, expiresAt }; return it to the browser as JSON.
 * ```
 */
export async function signSipUserToken(
  params: SipUserTokenParams,
): Promise<SipUserCredential> {
  const { secret, keyNumber } = params;
  const lifetime = params.lifetimeSeconds ?? 3600;
  if (!Number.isInteger(keyNumber) || keyNumber < 0 || keyNumber > 65535) {
    throw new BirdError("keyNumber must be an integer from 0 to 65535.");
  }
  if (!Number.isInteger(lifetime) || lifetime < 300 || lifetime > 604800) {
    throw new BirdError(
      "lifetimeSeconds must be an integer from 300 to 604800.",
    );
  }
  // JavaScript callers can pass a missing session property: never sign for "undefined".
  // Bird lowercases the SIP username before checking the password, so sign the lowercase form.
  const externalId =
    typeof params.externalId === "string"
      ? params.externalId.toLowerCase()
      : "";
  if (!/^[a-z0-9][a-z0-9._-]{0,63}$/.test(externalId)) {
    throw new BirdError(
      "externalId must be 1 to 64 letters, digits, '.', '_' or '-', starting with a letter or digit.",
    );
  }
  const trunkDomain =
    typeof params.trunkDomain === "string"
      ? params.trunkDomain.toLowerCase()
      : "";
  const datacenter = /^[a-z0-9-]+\.trunk\.([a-z0-9-]+(?:\.[a-z0-9-]+)+)$/.exec(
    trunkDomain,
  )?.[1];
  if (datacenter === undefined) {
    throw new BirdError(
      "trunkDomain must be a trunk's SIP domain, like <id>.trunk.eu1.sip.bird.com.",
    );
  }
  const key = decodeSecret(secret);

  const issuedAt = Math.floor(Date.now() / 1000);
  const expiresAt = issuedAt + lifetime;
  const claims = new DataView(new ArrayBuffer(11));
  claims.setUint8(0, 2);
  claims.setUint16(1, keyNumber);
  claims.setUint32(3, issuedAt);
  claims.setUint32(7, expiresAt);
  const authId = base32(new Uint8Array(claims.buffer));

  const hmacKey = await crypto.subtle.importKey(
    "raw",
    key,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = new Uint8Array(
    await crypto.subtle.sign(
      "HMAC",
      hmacKey,
      new TextEncoder().encode(`${trunkDomain}:${externalId}:${authId}`),
    ),
  );

  return {
    // The trunk's datacenter is the label after `.trunk.`; its edge is webrtc.<datacenter>.
    wsUrl: `wss://webrtc.${datacenter}/u`,
    sipUri: `sip:${externalId}@${trunkDomain}`,
    authId,
    password: base64url(mac.subarray(0, 15)),
    expiresAt: new Date(expiresAt * 1000).toISOString(),
  };
}

function decodeSecret(secret: string): Uint8Array<ArrayBuffer> {
  let raw = "";
  try {
    raw = /^[A-Za-z0-9_-]{43}$/.test(secret)
      ? atob(secret.replace(/-/g, "+").replace(/_/g, "/") + "=")
      : "";
  } catch {
    raw = "";
  }
  if (raw.length !== 32) {
    throw new BirdError(
      "secret must be the signing key's 43-character base64url secret.",
    );
  }
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function base32(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of bytes) {
    value = ((value << 8) | byte) & 0xffff;
    bits += 8;
    while (bits >= 5) {
      out += BASE32.charAt((value >>> (bits - 5)) & 31);
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32.charAt((value << (5 - bits)) & 31);
  return out;
}

function base64url(bytes: Uint8Array): string {
  let raw = "";
  for (const b of bytes) raw += String.fromCharCode(b);
  return btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
