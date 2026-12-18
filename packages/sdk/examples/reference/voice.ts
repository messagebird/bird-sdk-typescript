// Publishing constraints: see ../../../../AGENTS.md (Cross-SDK example catalog).

import { BirdClient } from "@messagebird/sdk";

const bird = new BirdClient({ apiKey: process.env.BIRD_API_KEY! });

export async function voiceGet() {
  const call = await bird.voice.legs.get("vcl_01k0p3v9wera3v6q6xw3e9y2mh");
  // A call still ringing or connected carries no economics yet.
  call.status; // "answered" | "no_answer" | "ringing" | …
}

export async function voiceList() {
  for await (const leg of bird.voice.legs.list()) {
    console.log(leg.id, leg.status);
  }
}

export async function voiceTrunksList() {
  for await (const trunk of bird.voice.trunks.list()) {
    // A trunk with no allow list and no session credentials admits nothing.
    console.log(trunk.id, trunk.domain, trunk.inbound_enabled);
  }
}

export async function voiceTrunksUpdate() {
  const trunk = await bird.voice.trunks.update("spt_01krdgeqcxet5s7t44vh8rt9mg", {
    // Each list replaces the previous one, so send what you want to end up with.
    ip_acls: [{ cidr: "203.0.113.0/24", description: "Amsterdam PBX" }],
  });
  console.log(trunk.ip_acls);
}

export async function voiceDestinationsList() {
  const destinations = await bird.voice.destinations.list();
  for (const destination of destinations.data) {
    console.log(destination.country_code, destination.enabled, destination.status);
  }
}

export async function voiceSessionCredentialsCreate() {
  const credential = await bird.voice.sessionCredentials.create();
  // The password is returned once. Until `expires_at` it can place billed calls.
  console.log(credential.username, credential.realm, credential.expires_at);
}

export async function voiceTrunksCreate() {
  const trunk = await bird.voice.trunks.create({
    name: "Lisbon office",
    sip_trunking_enabled: true,
    did_delivery_enabled: true,
  });
  console.log(trunk.id, trunk.domain);
}

export async function voiceTrunksGet() {
  const trunk = await bird.voice.trunks.get("trunk-id");
  console.log(trunk.name, trunk.did_delivery_enabled, trunk.sip_trunking_enabled);
}

export async function voiceTrunksDelete() {
  await bird.voice.trunks.delete("trunk-id");
}

export async function voiceTrunksGatewaysList() {
  const gateways = await bird.voice.trunks.gateways.list("TRUNK_ID");
  for (const gateway of gateways.data) {
    console.log(gateway.id, gateway.priority);
  }
}

export async function voiceTrunksGatewaysGet() {
  const gateway = await bird.voice.trunks.gateways.get("TRUNK_ID", "GATEWAY_ID");
  console.log(gateway.id, gateway.priority);
}

export async function voiceTrunksGatewaysCreate() {
  const gateway = await bird.voice.trunks.gateways.create("TRUNK_ID", {
    sip_uri: "sip:pbx.example.com:5060",
    priority: 0,
    destination_format: "1234#{number}",
  });
  console.log(gateway.id, gateway.priority);
}

export async function voiceTrunksGatewaysUpdate() {
  const gateway = await bird.voice.trunks.gateways.update("TRUNK_ID", "GATEWAY_ID", {
    priority: 10,
  });
  console.log(gateway.id, gateway.priority);
}

export async function voiceTrunksGatewaysDelete() {
  await bird.voice.trunks.gateways.delete("TRUNK_ID", "GATEWAY_ID");
}

export async function voiceRingGroupsList() {
  const groups = await bird.voice.ringGroups.list();
  for (const group of groups.data) {
    console.log(group.id, group.name, group.online_member_count);
  }
}

export async function voiceRingGroupsGet() {
  const group = await bird.voice.ringGroups.get("RING_GROUP_ID");
  console.log(group.id, group.name, group.online_member_count);
}

export async function voiceRingGroupsCreate() {
  const group = await bird.voice.ringGroups.create({ name: "Support" });
  console.log(group.id, group.name);
}

export async function voiceRingGroupsUpdate() {
  const group = await bird.voice.ringGroups.update("RING_GROUP_ID", { name: "Tier 2 support" });
  console.log(group.id, group.name);
}

export async function voiceRingGroupsDelete() {
  await bird.voice.ringGroups.delete("RING_GROUP_ID");
}

export async function voiceRingGroupsMembersList() {
  const members = await bird.voice.ringGroups.members.list("RING_GROUP_ID");
  for (const member of members.data) {
    console.log(member.user_id);
  }
}

export async function voiceRingGroupsMembersCreate() {
  const member = await bird.voice.ringGroups.members.create("RING_GROUP_ID", { user_id: "USER_ID" });
  console.log(member.user_id);
}

export async function voiceRingGroupsMembersDelete() {
  await bird.voice.ringGroups.members.delete("RING_GROUP_ID", "USER_ID");
}

export async function voiceNumbersList() {
  for await (const number of bird.voice.numbers.list()) {
    console.log(number.id, number.phone_number, number.country_code);
  }
}

export async function voiceNumbersGet() {
  const number = await bird.voice.numbers.get("number-id");
  console.log(number.phone_number, number.directions);
}

export async function voiceNumbersUpdate() {
  const number = await bird.voice.numbers.update("number-id", { name: "Support line" });
  console.log(number.id, number.name);
}

export async function voiceSettingsGet() {
  const settings = await bird.voice.settings.get();
  console.log(settings.inbound_configuration.route.type);
}

export async function voiceSettingsUpdate() {
  const settings = await bird.voice.settings.update({
    inbound_configuration: { route: { type: "trunk", trunk_id: "spt_01krdgeqcxet5s7t44vh8rt9mg" } },
  });
  console.log(settings.inbound_configuration.route.type);
}

export async function voiceVerifiedNumbersList() {
  for await (const verifiedNumber of bird.voice.verifiedNumbers.list()) {
    console.log(verifiedNumber.id, verifiedNumber.phone_number, verifiedNumber.status);
  }
}

export async function voiceVerifiedNumbersGet() {
  const verifiedNumber = await bird.voice.verifiedNumbers.get("vvn_01krdgeqcxet5s7t44vh8rt9mg");
  console.log(verifiedNumber.phone_number, verifiedNumber.status, verifiedNumber.verified_at);
}

export async function voiceVerifiedNumbersVerify() {
  const verifiedNumber = await bird.voice.verifiedNumbers.verify("vvn_01krdgeqcxet5s7t44vh8rt9mg", { code: "123456" });
  console.log(verifiedNumber.id, verifiedNumber.status);
}

export async function voiceVerifiedNumbersCreate() {
  // This places a verification call to the number that reads out a code.
  const verifiedNumber = await bird.voice.verifiedNumbers.create({ phone_number: "+14155551234", name: "Support line" });
  console.log(verifiedNumber.id, verifiedNumber.status);
}

export async function voiceVerifiedNumbersUpdate() {
  const verifiedNumber = await bird.voice.verifiedNumbers.update("vvn_01krdgeqcxet5s7t44vh8rt9mg", { name: "Sales line" });
  console.log(verifiedNumber.name);
}

export async function voiceVerifiedNumbersDelete() {
  await bird.voice.verifiedNumbers.delete("vvn_01krdgeqcxet5s7t44vh8rt9mg");
}

export async function voiceDestinationsUpdate() {
  const destinations = await bird.voice.destinations.update({
    destinations: [{ country_code: "PT", enabled: true }],
  });
  console.log(destinations.data?.length ?? 0);
}

export async function voiceCreateCall() {
  const call = await bird.voice.calls.create({
    from: "+12025550100",
    to: "+12025550101",
    sequence: {
      id: "vsq_01krdgeqcxet5s7t44vh8rt9mg",
      entry_node_id: "start",
      trigger_data: {},
    },
  });
  console.log(call.id, call.initial_leg_id, call.sequence?.run_id);
}

export async function voiceCallRecordings() {
  const inventory = await bird.voice.calls.recordings.list("vcs_01krdgeqcxet5s7t44vh8rt9mg");
  for (const recording of inventory.recordings) {
    console.log(recording.leg_id, recording.id);
  }
}

export async function voiceCallTranscript() {
  const transcript = await bird.voice.calls.transcript("vcs_01krdgeqcxet5s7t44vh8rt9mg");
  for (const cue of transcript.cues) {
    console.log(cue.text);
  }
}

export async function voiceSipUsersList() {
  for await (const user of bird.voice.sipUsers.list({
    external_id: "agent-1042",
  })) {
    console.log(user.id, user.external_id, user.enabled);
  }
}

export async function voiceSipUsersGet() {
  const user = await bird.voice.sipUsers.get("vsu_01krdgeqcxet5s7t44vh8rt9mg");
  console.log(user.external_id, user.enabled, user.credential_version);
}

export async function voiceSipUsersCreate() {
  const user = await bird.voice.sipUsers.create({
    external_id: "agent-1042",
    display_name: "Ada Lovelace",
    routing_data: { team: "support", priority: 2 },
  });
  console.log(user.id, user.external_id);
}

export async function voiceSipUsersUpdate() {
  // Disabling refuses registration and removes the user's current registrations.
  const user = await bird.voice.sipUsers.update(
    "vsu_01krdgeqcxet5s7t44vh8rt9mg",
    { enabled: false },
  );
  console.log(user.id, user.enabled);
}

export async function voiceSipUsersDelete() {
  // Remove the user from its ring groups in the dashboard first.
  await bird.voice.sipUsers.delete("vsu_01krdgeqcxet5s7t44vh8rt9mg");
}

export async function voiceSipUsersIssueCredential() {
  // A static credential is for a phone: enter username, password and domain, and leave its Auth ID blank.
  const credential = await bird.voice.sipUsers.issueCredential(
    "vsu_01krdgeqcxet5s7t44vh8rt9mg",
    {
      type: "static",
      trunk_id: "spt_01kxp5bb9qf878642atrf0xy5r",
    },
  );
  // The password is returned once: hand it to the phone's owner privately, never in logs.
  console.log(credential.username, credential.domain);
}

export async function voiceSipUsersRevokeCredentials() {
  // Every static password stops working; issue a new one for the user's phones.
  const user = await bird.voice.sipUsers.revokeCredentials(
    "vsu_01krdgeqcxet5s7t44vh8rt9mg",
  );
  console.log(user.credential_version, user.not_before);
}

export async function voiceRegistrationsList() {
  for await (const registration of bird.voice.registrations.list({
    sip_user_id: "vsu_01krdgeqcxet5s7t44vh8rt9mg",
  })) {
    if (registration.type === "sip_user") {
      console.log(
        registration.id,
        registration.trunk_id,
        registration.transport,
        registration.connected,
      );
    }
  }
}

export async function voiceRegistrationsGet() {
  const registration = await bird.voice.registrations.get(
    "vur_01krdgeqcxet5s7t44vh8rt9mg",
  );
  console.log(
    registration.type,
    registration.connected,
    registration.expires_at,
  );
}

export async function voiceRegistrationsUpdate() {
  // Only a signed-in user can change their own browser-phone registration; an API key acts for no user and gets 403 Forbidden.
  const registration = await bird.voice.registrations.update(
    "vur_01krdgeqcxet5s7t44vh8rt9mg",
    { accepting_calls: false },
  );
  if (registration.type === "user") {
    console.log(
      registration.accepting_calls,
      registration.not_accepting_reason,
    );
  }
}
