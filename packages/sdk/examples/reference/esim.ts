import { BirdClient } from "@messagebird/sdk";

const bird = new BirdClient({ apiKey: process.env.BIRD_API_KEY! });

export async function createEsimBatch() {
  const offerId = "eof_01krdgeqcxet5s7t44vh8rt9mg";
  const quote = await bird.esim.offers.checkoutOptions(offerId);
  const batch = await bird.esim.orders.batches.create({
    orders: Array.from({ length: 10 }, (_, index) => ({
      offer_id: offerId,
      offer_revision: quote.one_time.offer_revision,
      expected_price: quote.one_time.price,
      display_name: `Traveler ${index + 1}`,
    })),
  }, { idempotencyKey: "trip-8812-esims" });
  console.log(batch.id, batch.orders.map(order => order.status));
}

export async function getEsimBatch() {
  const batch = await bird.esim.orders.batches.get("eob_01krdgeqcxet5s7t44vh8rt9mg");
  for (const order of batch.orders) {
    console.log(order.id, order.status, order.esim_id, order.funding, order.failure_code);
  }
}
