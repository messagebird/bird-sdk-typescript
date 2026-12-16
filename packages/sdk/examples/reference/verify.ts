// HAND-WRITTEN example source for GENERATED verify methods. Compiled +
// type-checked (examples/tsconfig.json includes **/*.ts, aliasing
// @messagebird/sdk -> ../src). Each `bird:snippet` region is the single source
// of truth for that key: the surfacegen TS writer injects it (unmarked) as the
// @example on the generated method, and docsnippet-gen extracts it here for the
// docs site + README.

import { BirdClient } from "@messagebird/sdk";

const bird = new BirdClient({ apiKey: process.env.BIRD_API_KEY! });

export async function verifyVerificationsCreate() {
  const verification = await bird.verify.verifications.create({
    to: { phone_number: "+15551234567" },
  });
  console.log(verification.id, verification.status);
}

export async function verifyVerificationsCheck() {
  const result = await bird.verify.verifications.check({
    to: { phone_number: "+15551234567" },
    code: "123456",
  });
  console.log(result.success);
}

export async function verifyVerificationsNextChannel() {
  const verification = await bird.verify.verifications.nextChannel({
    to: { phone_number: "+15551234567" },
  });
  console.log(verification.last_channel);
}

export async function verifyFlashCallsCreate() {
  // Save a unique key and the first request time. Reuse the key for retries
  // within three hours of that first request. Later retries or lost responses
  // do not restart the window. An expired key can place another billable call.
  const verification = await bird.verify.flashCalls.create(
    { to: { phone_number: "+14155552671" } },
    { idempotencyKey: "signup-flash-123" },
  );
  console.log(verification.id, verification.flash_call);
}

export async function verifyFlashCallsCheck() {
  const result = await bird.verify.flashCalls.check({
    to: { phone_number: "+14155552671" },
    code: "0042",
  });
  console.log(result.success, result.reason);
}

export async function verifyFlashCallsSettingsGet() {
  const settings = await bird.verify.flashCalls.settings.get();
  console.log(settings.enabled, settings.countries, settings.spend_limit);
}

export async function verifyVerificationsGet() {
  const verification = await bird.verify.verifications.get(
    "vrf_01krdgeqcxet5s7t44vh8rt9mg",
  );
  console.log(verification.status, verification.flash_call);
}

export async function verifyFlashCallsSettingsUpdate() {
  // Use a key with verify_management:write. Omit the limit to keep it.
  const settings = await bird.verify.flashCalls.settings.update({
    allowed_countries: ["US"],
  });
  console.log(settings.allowed_countries, settings.workspace_spend_limit);
}

export async function verifyVerificationsList() {
  // For an uncertain request at 10:00 UTC, include the preceding 120 seconds.
  // Iteration follows pagination. Do not filter by the last-used channel.
  for await (const verification of bird.verify.verifications.list({
    phone_number: "+14155552671",
    created_after: "2026-12-15T09:58:00Z",
    created_before: "2026-12-15T10:01:00Z",
    limit: 100,
  })) {
    if (
      verification.channels?.some((entry) => entry.channel === "flash_call")
    ) {
      console.log(verification.id, verification.status, verification.metadata);
    }
  }
  // Correlate candidates with saved metadata or events. An empty or ambiguous
  // result does not prove no call occurred. Reads can lag recent changes.
}
