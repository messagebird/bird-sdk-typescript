import { BirdClient } from "@messagebird/sdk";

const bird = new BirdClient({ apiKey: process.env.BIRD_API_KEY! });

export async function billingRatesSmsOutbound() {
  for await (const rate of bird.billingRates.smsOutbound({ country_code: "US" })) {
    console.log(rate);
  }
}

export async function billingRatesSmsInbound() {
  for await (const rate of bird.billingRates.smsInbound({ country_code: "US" })) {
    console.log(rate);
  }
}

export async function billingRatesSmsSenders() {
  for await (const rate of bird.billingRates.smsSenders({ country_code: "US" })) {
    console.log(rate);
  }
}

export async function billingRatesSms10dlc() {
  for await (const rate of bird.billingRates.sms10dlc()) {
    console.log(rate);
  }
}

export async function billingRatesMmsOutbound() {
  for await (const rate of bird.billingRates.mmsOutbound({ country_code: "US" })) {
    console.log(rate);
  }
}

export async function billingRatesMmsInbound() {
  for await (const rate of bird.billingRates.mmsInbound({ country_code: "US" })) {
    console.log(rate);
  }
}

export async function billingRatesWhatsappOutbound() {
  for await (const rate of bird.billingRates.whatsappOutbound({ country_code: "US" })) {
    console.log(rate);
  }
}

export async function billingRatesWhatsappCallingOutbound() {
  for await (const rate of bird.billingRates.whatsappCallingOutbound({ country_code: "US" })) {
    console.log(rate);
  }
}

export async function billingRatesWhatsappCallingInbound() {
  for await (const rate of bird.billingRates.whatsappCallingInbound()) {
    console.log(rate);
  }
}

export async function billingRatesVoiceOutbound() {
  for await (const rate of bird.billingRates.voiceOutbound({ country_code: "US" })) {
    console.log(rate);
  }
}

export async function billingRatesVoiceInbound() {
  for await (const rate of bird.billingRates.voiceInbound({ country_code: "US" })) {
    console.log(rate);
  }
}

export async function billingRatesVoiceFeatures() {
  for await (const rate of bird.billingRates.voiceFeatures()) {
    console.log(rate);
  }
}

export async function billingRatesNumbers() {
  for await (const rate of bird.billingRates.numbers({ country_code: "US" })) {
    console.log(rate);
  }
}

export async function billingRatesEmail() {
  for await (const rate of bird.billingRates.email()) {
    console.log(rate);
  }
}

export async function billingRatesAmb() {
  for await (const rate of bird.billingRates.amb()) {
    console.log(rate);
  }
}

export async function billingRatesLookupPhoneNumber() {
  for await (const rate of bird.billingRates.lookupPhoneNumber()) {
    console.log(rate);
  }
}

export async function billingRatesLookupEmail() {
  for await (const rate of bird.billingRates.lookupEmail()) {
    console.log(rate);
  }
}

export async function billingRatesOperatorNetworks() {
  const networks = await bird.billingRates.operatorNetworks();
  console.log(networks.data);
}
