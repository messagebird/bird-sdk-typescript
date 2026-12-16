import { BirdClient } from "@messagebird/sdk";

const bird = new BirdClient({ apiKey: process.env.BIRD_API_KEY! });
const phoneNumber = process.env.BIRD_FLASH_PHONE;
if (!phoneNumber)
  throw new Error("Set BIRD_FLASH_PHONE to a number you control.");

const code = process.env.BIRD_FLASH_CODE;
if (code) {
  const result = await bird.verify.flashCalls.check({
    to: { phone_number: phoneNumber },
    code,
  });
  console.log(result.success, result.reason);
} else {
  const settings = await bird.verify.flashCalls.settings.get();
  console.log(settings.enabled, settings.countries, settings.spend_limit);
  if (!settings.enabled)
    throw new Error("Ask Bird to enable Flash Call for this organization.");
  const idempotencyKey = process.env.BIRD_FLASH_IDEMPOTENCY_KEY;
  if (!idempotencyKey)
    throw new Error(
      "Set BIRD_FLASH_IDEMPOTENCY_KEY to a unique key for this call and retain it for retries.",
    );
  // Save the first request time with the key. Retry only within three hours
  // of that first request. Later retries or lost responses do not restart
  // the window. An expired key can place another billable call.
  // After the deadline, reconcile by recipient and creation time before creating again.
  const verification = await bird.verify.flashCalls.create(
    { to: { phone_number: phoneNumber } },
    { idempotencyKey },
  );
  console.log(verification.id, verification.flash_call);
  // Save the ID to recover status after a lost check response. Run again with
  // BIRD_FLASH_CODE set to the caller number or suffix, preserving leading zeroes.
}
