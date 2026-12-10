import { afterEach, describe, expect, it, vi } from "vitest";
import { BirdError } from "../src/errors.js";
import { signSipUserToken } from "../src/sip-user-token.js";

// The test vector the SIP users guide published, which
// backend/internal/app/voice/sipusers/digest.go verifies.
const vector = {
  key: "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8",
  secret: "bsk_1_AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8",
  issuedAt: 1796115600,
  trunkDomain: "01kxp5bb9qf878642atrf0xy5r.trunk.eu1.sip.bird.com",
  externalId: "agent-1042",
  authId: "aiaac2yorsigwdu2ua",
  password: "jEINv6Zx7rrz87_SW4mv",
};

afterEach(() => {
  vi.useRealTimers();
});

describe("signSipUserToken", () => {
  it("matches the published vector", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(vector.issuedAt * 1000);
    const credential = await signSipUserToken({
      secret: vector.secret,
      trunkDomain: vector.trunkDomain.toUpperCase(),
      externalId: vector.externalId.toUpperCase(),
      lifetimeSeconds: 3600,
    });
    expect(credential).toEqual({
      wsUrl: "wss://webrtc.eu1.sip.bird.com/u",
      sipUri: `sip:${vector.externalId}@${vector.trunkDomain}`,
      authId: vector.authId,
      password: vector.password,
      expiresAt: "2026-12-01T10:00:00.000Z",
    });
  });

  it.each([
    { secret: "too-short" },
    { secret: vector.key },
    { secret: `bsk_65536_${vector.key}` },
    { secret: `bsk__${vector.key}` },
    { lifetimeSeconds: 299 },
    { lifetimeSeconds: 604801 },
    { trunkDomain: "sip.example.com" },
    { externalId: "" },
    { externalId: undefined as unknown as string },
    { externalId: "agent 1042" },
    { trunkDomain: `${vector.trunkDomain}:5061` },
    { trunkDomain: "abc.trunk." },
  ])("refuses %o", async (override) => {
    await expect(
      signSipUserToken({
        secret: vector.secret,
        trunkDomain: vector.trunkDomain,
        externalId: vector.externalId,
        ...override,
      }),
    ).rejects.toBeInstanceOf(BirdError);
  });
});
