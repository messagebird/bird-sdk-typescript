// HAND-WRITTEN example source for GENERATED whatsapp methods. Compiled +
// type-checked (examples/tsconfig.json includes **/*.ts, aliasing
// @messagebird/sdk -> ../src). Each `bird:snippet` region is the single source
// of truth for that key: the surfacegen TS writer injects it (unmarked) as the
// @example on the generated method, and docsnippet-gen extracts it here for the
// docs site + README. `send` stays hand-written, so its example stays inline in
// src/resources/whatsapp.ts.

import { BirdClient } from "@messagebird/sdk";

const bird = new BirdClient({ apiKey: process.env.BIRD_API_KEY! });

export async function whatsappGet() {
  const msg = await bird.whatsapp.get("wa_abc123");
  msg.status; // "accepted" | "delivered" | …
}

export async function whatsappList() {
  for await (const msg of bird.whatsapp.list({ status: ["delivered"] })) {
    console.log(msg.id, msg.status);
  }
}

export async function whatsappListEvents() {
  const { data } = await bird.whatsapp.listEvents("wa_abc123");
  for (const event of data) console.log(event.type, event.occurred_at);
}

export async function whatsappMarkRead() {
  const ack = await bird.whatsapp.markRead("wam_01krdgeqcxet5s7t44vh8rt9mg", {
    typing_indicator: true,
  });
  ack.typing_indicator; // true
}

export async function whatsappReactionSet() {
  const reaction = await bird.whatsapp.reaction.set("wam_01krdgeqcxet5s7t44vh8rt9mg", {
    emoji: "\u{1F44D}",
  });
  console.log(reaction.id, reaction.emoji);
}

export async function whatsappReactionRemove() {
  await bird.whatsapp.reaction.remove("wam_01krdgeqcxet5s7t44vh8rt9mg");
}

export async function whatsappReactionListEvents() {
  for await (const event of bird.whatsapp.reaction.listEvents("wam_01krdgeqcxet5s7t44vh8rt9mg")) {
    console.log(event.id, event.emoji, event.status);
  }
}

export async function whatsappTemplatesList() {
  for await (const tpl of bird.whatsapp.templates.list()) {
    console.log(tpl.slug, tpl.status, tpl.available_languages);
  }
}

export async function whatsappTemplatesGet() {
  const tpl = await bird.whatsapp.templates.get("bird_otp");
  console.log(tpl.default_language, tpl.live_version_id);
}

export async function whatsappTemplatesVersionsList() {
  for await (const version of bird.whatsapp.templates.versions.list("bird_otp")) {
    console.log(version.id, version.version_number);
  }
}

export async function whatsappTemplatesVersionsGet() {
  const version = await bird.whatsapp.templates.versions.get(
    "bird_otp",
    "wav_01ky4x8e4genzb7way45txfkm1",
  );
  console.log(version.id, Object.keys(version.languages));
}

export async function whatsappTemplatesVersionsLanguagesList() {
  const { data } = await bird.whatsapp.templates.versions.languages.list(
    "bird_otp",
    "wav_01ky4x8e4genzb7way45txfkm1",
  );
  for (const language of data) console.log(language.language, language.status);
}

export async function whatsappTemplatesVersionsLanguagesGet() {
  const language = await bird.whatsapp.templates.versions.languages.get(
    "bird_otp",
    "wav_01ky4x8e4genzb7way45txfkm1",
    "nl-BE",
  );
  for (const component of language.components) console.log(component.type);
}

export async function whatsappTemplatesCreate() {
  const template = await bird.whatsapp.templates.create({
    waba: "102290129340398",
    slug: "order_update",
    name: "Order update",
    category: "utility",
    default_language: "en",
    languages: {
      en: {
        components: [
          {
            type: "body",
            text: "Your order {{order_id}} has shipped.",
            example_parameters: [{ type: "text", name: "order_id", text: "A-4192" }],
          },
        ],
      },
    },
  });
  console.log(template.id, template.draft_version_id);
}

export async function whatsappTemplatesUpdate() {
  const template = await bird.whatsapp.templates.update("order_update", {
    name: "Order shipped",
  });
  console.log(template.slug, template.name);
}

export async function whatsappTemplatesDelete() {
  await bird.whatsapp.templates.delete("order_update");
}

export async function whatsappTemplatesListEvents() {
  for await (const event of bird.whatsapp.templates.listEvents("order_update", { language: "en-US" })) {
    console.log(event.created_at, event.type, event.summary);
  }
}

export async function whatsappTemplatesDuplicate() {
  const copy = await bird.whatsapp.templates.duplicate("bird_otp", {
    waba: "102290129340398",
    slug: "acme_otp",
  });
  console.log(copy.slug, copy.draft_version_id);
}

export async function whatsappTemplatesVersionsCreate() {
  const draft = await bird.whatsapp.templates.versions.create("order_update");
  console.log(draft.id);
}

export async function whatsappTemplatesVersionsDelete() {
  await bird.whatsapp.templates.versions.delete("order_update", "wav_01krdgeqcxet5s7t44vh8rt9mg");
}

export async function whatsappTemplatesVersionsSubmit() {
  const draftId = "wav_01krdgeqcxet5s7t44vh8rt9mg";
  const check = await bird.whatsapp.templates.versions.submit("order_update", draftId, {
    validate_only: true,
  });
  for (const problem of check.errors) console.log(problem.language, problem.field, problem.message);
  if (check.valid) {
    const submitted = await bird.whatsapp.templates.versions.submit("order_update", draftId);
    console.log(submitted.version?.id);
  }
}

export async function whatsappTemplatesVersionsLanguagesSet() {
  const saved = await bird.whatsapp.templates.versions.languages.set(
    "order_update",
    "wav_01krdgeqcxet5s7t44vh8rt9mg",
    "es",
    {
      components: [
        {
          type: "body",
          text: "Tu pedido {{order_id}} ya fue enviado.",
          example_parameters: [{ type: "text", name: "order_id", text: "A-4192" }],
        },
      ],
    },
  );
  console.log(saved.language, saved.revision);
}

export async function whatsappTemplatesVersionsLanguagesDelete() {
  await bird.whatsapp.templates.versions.languages.delete(
    "order_update",
    "wav_01krdgeqcxet5s7t44vh8rt9mg",
    "es",
  );
}

export async function whatsappTemplatesVersionsLanguagesDiscard() {
  const restored = await bird.whatsapp.templates.versions.languages.discard(
    "order_update",
    "wav_01krdgeqcxet5s7t44vh8rt9mg",
    "en",
  );
  console.log(restored.language, restored.revision);
}

export async function whatsappNumbersList() {
  for await (const number of bird.whatsapp.numbers.list({ status: ["connected"] })) {
    console.log(number.id, number.phone_number, number.status);
  }
}

export async function whatsappNumbersGet() {
  const number = await bird.whatsapp.numbers.get("wan_01krdgeqcxet5s7t44vh8rt9mg");
  console.log(number.status, number.quality_rating, number.messaging_limit);
}

export async function whatsappNumbersCreate() {
  const number = await bird.whatsapp.numbers.create({
    number_id: "nda_01krdgeqcxet5s7t44vh8rt9mg",
    name: "Support US",
  });
  // preparing; read it back until awaiting_signup, then open finish_setup_url.
  console.log(number.id, number.status);
}

export async function whatsappNumbersUpdate() {
  const number = await bird.whatsapp.numbers.update("wan_01krdgeqcxet5s7t44vh8rt9mg", {
    name: "Support US",
    conversations_enabled: true,
  });
  console.log(number.name, number.conversations_enabled);
}

export async function whatsappNumbersDelete() {
  await bird.whatsapp.numbers.delete("wan_01krdgeqcxet5s7t44vh8rt9mg");
}

export async function whatsappFilesGet() {
  const file = await bird.whatsapp.files.get("waf_01kyb2m4xq7whs0d8n3prv6tez");
  // Send it from file.from before expires_at, as file_id on a media send.
  console.log(file.name, file.mime_type, file.from, file.expires_at);
}

export async function whatsappNumbersProfileGet() {
  const profile = await bird.whatsapp.numbers.profile.get("wan_01krdgeqcxet5s7t44vh8rt9mg");
  console.log(profile.display_name, profile.description, profile.websites);
}

export async function whatsappNumbersCallingGet() {
  const calling = await bird.whatsapp.numbers.calling.get("wan_01krdgeqcxet5s7t44vh8rt9mg");
  console.log(calling.enabled, calling.permission_mode, calling.restrictions);
}

export async function whatsappNumbersCallingUpdate() {
  const calling = await bird.whatsapp.numbers.calling.update("wan_01krdgeqcxet5s7t44vh8rt9mg", {
    enabled: true,
    call_button: { enabled: true, countries: ["NL", "BE"] },
  });
  console.log(calling.enabled, calling.voice_number_id);
}

export async function whatsappNumbersListEvents() {
  for await (const event of bird.whatsapp.numbers.listEvents(
    "wan_01krdgeqcxet5s7t44vh8rt9mg",
  )) {
    console.log(event.created_at, event.type, event.summary);
  }
}

export async function whatsappBusinessAccountsList() {
  for await (const account of bird.whatsapp.businessAccounts.list()) {
    console.log(account.id, account.name, account.status);
  }
}

export async function whatsappBusinessAccountsGet() {
  const account = await bird.whatsapp.businessAccounts.get("waa_01krdgeqcxet5s7t44vh8rt9mg");
  console.log(account.account_review_status, account.business_verification_status);
}

export async function whatsappStatsSummary() {
  const summary = await bird.whatsapp.stats.summary({
    from: "2026-08-01",
    to: "2026-08-31",
    timezone: "Europe/Amsterdam",
  });
  console.log(summary.delivery, summary.latency);
}

export async function whatsappStatsDaily() {
  const stats = await bird.whatsapp.stats.daily({ from: "2026-08-01", to: "2026-08-31" });
  for (const point of stats.data ?? []) {
    console.log(point.bucket, point.delivery);
  }
}

export async function whatsappStatsHourly() {
  const stats = await bird.whatsapp.stats.hourly({
    from: "2026-08-30T00:00:00Z",
    to: "2026-08-31T00:00:00Z",
  });
  for (const point of stats.data ?? []) {
    console.log(point.bucket, point.delivery);
  }
}

export async function whatsappStatsByErrorCode() {
  const stats = await bird.whatsapp.stats.byErrorCode({ from: "2026-08-01", to: "2026-08-31" });
  for (const row of stats.data ?? []) {
    console.log(row.error_code, row.count);
  }
}

export async function whatsappStatsByTemplate() {
  const stats = await bird.whatsapp.stats.byTemplate({ from: "2026-08-01", to: "2026-08-31" });
  for (const row of stats.data ?? []) {
    console.log(row.template_id, row.delivery);
  }
}

export async function whatsappStatsByTemplateCategory() {
  const stats = await bird.whatsapp.stats.byTemplateCategory({ from: "2026-08-01", to: "2026-08-31" });
  for (const row of stats.data ?? []) {
    console.log(row.category, row.delivery);
  }
}

export async function whatsappStatsByTag() {
  const stats = await bird.whatsapp.stats.byTag({ from: "2026-08-01", to: "2026-08-31" });
  for (const row of stats.data ?? []) {
    console.log(row.tag, row.delivery);
  }
}

export async function whatsappStatsByPhoneNumber() {
  const stats = await bird.whatsapp.stats.byPhoneNumber({ from: "2026-08-01", to: "2026-08-31" });
  for (const row of stats.data ?? []) {
    console.log(row.phone_number, row.delivery);
  }
}

export async function whatsappStatsByCountry() {
  const stats = await bird.whatsapp.stats.byCountry({ from: "2026-08-01", to: "2026-08-31" });
  for (const row of stats.data ?? []) {
    console.log(row.country, row.delivery);
  }
}

export async function whatsappStatsInboundSummary() {
  const summary = await bird.whatsapp.stats.inbound.summary({ from: "2026-05-01", to: "2026-05-31" });
  console.log(summary.received);
}

export async function whatsappStatsInboundDaily() {
  const stats = await bird.whatsapp.stats.inbound.daily({ from: "2026-05-01", to: "2026-05-31" });
  for (const point of stats.data ?? []) {
    console.log(point.bucket, point.received);
  }
}

export async function whatsappStatsInboundHourly() {
  const stats = await bird.whatsapp.stats.inbound.hourly({
    from: "2026-05-30T00:00:00Z",
    to: "2026-05-31T00:00:00Z",
  });
  for (const point of stats.data ?? []) {
    console.log(point.bucket, point.received);
  }
}

export async function whatsappStatsInboundByPhoneNumber() {
  const stats = await bird.whatsapp.stats.inbound.byPhoneNumber({ from: "2026-05-01", to: "2026-05-31" });
  for (const row of stats.data ?? []) {
    console.log(row.phone_number, row.received);
  }
}

export async function whatsappStatsInboundByAd() {
  // A "post" referral counts in the by-post breakdown instead.
  const stats = await bird.whatsapp.stats.inbound.byAd({ from: "2026-11-04", to: "2026-12-04" });
  for (const row of stats.data ?? []) {
    console.log(row.ad_id, row.headline, row.received);
  }
}

export async function whatsappStatsInboundByPost() {
  // Only referrals with source_type "post" count. Ads are in the by-ad breakdown.
  const stats = await bird.whatsapp.stats.inbound.byPost({ from: "2026-11-04", to: "2026-12-04" });
  for (const row of stats.data ?? []) {
    console.log(row.post_id, row.headline, row.received);
  }
}

export async function whatsappGroupsCreate() {
  const group = await bird.whatsapp.groups.create({
    whatsapp_number_id: "wan_01krdgeqcxet5s7t44vh8rt9mg",
    subject: "Norwood Fleet — Tuesday route",
  });
  console.log(group.id, group.status); // pending; read it back for the invite link
}

export async function whatsappGroupsList() {
  for await (const group of bird.whatsapp.groups.list()) {
    console.log(group.id, group.subject, group.participant_count);
  }
}

export async function whatsappGroupsGet() {
  const group = await bird.whatsapp.groups.get("wag_01krdgeqcxet5s7t44vh8rt9mg");
  console.log(group.status, group.invite_link);
}

export async function whatsappGroupsUpdate() {
  const group = await bird.whatsapp.groups.update("wag_01krdgeqcxet5s7t44vh8rt9mg", {
    subject: "Norwood Fleet — Wednesday route",
  });
  console.log(group.last_operation?.status); // pending until WhatsApp reports back
}

export async function whatsappGroupsDelete() {
  const group = await bird.whatsapp.groups.delete("wag_01krdgeqcxet5s7t44vh8rt9mg");
  console.log(group.last_operation?.status); // pending until WhatsApp confirms it
}

export async function whatsappGroupsInviteLinkRotate() {
  const link = await bird.whatsapp.groups.inviteLink.rotate("wag_01krdgeqcxet5s7t44vh8rt9mg");
  console.log(link.invite_link); // every earlier link has stopped working
}

export async function whatsappGroupsParticipantsRemove() {
  const group = await bird.whatsapp.groups.participants.remove(
    "wag_01krdgeqcxet5s7t44vh8rt9mg",
    "BR.1566655121691972",
  );
  console.log(group.participants?.length);
}

export async function whatsappGroupsJoinRequestsList() {
  for await (const request of bird.whatsapp.groups.joinRequests.list(
    "wag_01krdgeqcxet5s7t44vh8rt9mg",
  )) {
    console.log(request.id, request.bsuid);
  }
}

export async function whatsappGroupsJoinRequestsApprove() {
  const result = await bird.whatsapp.groups.joinRequests.approve(
    "wag_01krdgeqcxet5s7t44vh8rt9mg",
    { join_request_ids: ["wgj_01krdgeqcxet5s7t44vh8rt9mg"] },
  );
  console.log(result.decided.length, result.failed.length);
}

export async function whatsappGroupsJoinRequestsReject() {
  const result = await bird.whatsapp.groups.joinRequests.reject(
    "wag_01krdgeqcxet5s7t44vh8rt9mg",
    { join_request_ids: ["wgj_01krdgeqcxet5s7t44vh8rt9mg"] },
  );
  for (const failure of result.failed) {
    console.log(failure.join_request_id, failure.error.description);
  }
}

export async function whatsappGroupsPinsCreate() {
  const pin = await bird.whatsapp.groups.pins.create("wag_01krdgeqcxet5s7t44vh8rt9mg", {
    message_id: "wam_01kya19eknftrs2s6p82asmvnh",
  });
  console.log(pin.pinned_until);
}

export async function whatsappGroupsPinsDelete() {
  const group = await bird.whatsapp.groups.pins.delete(
    "wag_01krdgeqcxet5s7t44vh8rt9mg",
    "wam_01kya19eknftrs2s6p82asmvnh",
  );
  console.log(group.pinned_messages?.length);
}

export async function whatsappKeywordRulesList() {
  const rules = await bird.whatsapp.keywordRules.list({ operation: "opt_out" });
  for (const rule of rules.data ?? []) {
    console.log(rule.scope, rule.effective_keywords);
  }
}

export async function whatsappKeywordRulesGet() {
  // Bird's rules and yours share the `wkr_` id space; `scope` tells them apart.
  const rule = await bird.whatsapp.keywordRules.get("wkr_01m2kj8x4te9p0rr7e5w2n1abc");
  console.log(rule.scope, rule.reply);
}

export async function whatsappKeywordRulesCreate() {
  const rule = await bird.whatsapp.keywordRules.create({
    operation: "opt_out",
    country: "US", // the SENDER's country, from their own number
    reply: "You're off the list. ACME Courier won't message you again.",
  });
  // effective_keywords is Bird's set plus any of your own.
  console.log(rule.id, rule.effective_keywords);
}

export async function whatsappKeywordRulesUpdate() {
  // Omitting keywords leaves the set alone; an empty array clears your additions
  // back to Bird's. reply: null switches the auto-reply off and still records
  // the opt-out.
  const rule = await bird.whatsapp.keywordRules.update("wkr_01m2kj8x4te9p0rr7e5w2n1abc", {
    keywords: ["no more texts", "remove me"],
  });
  console.log(rule.effective_keywords);
}

export async function whatsappKeywordRulesDelete() {
  // The next rule in the ladder answers the scope, which is another rule of yours if you hold a less specific one.
  await bird.whatsapp.keywordRules.delete("wkr_01m2kj8x4te9p0rr7e5w2n1abc");
}

export async function whatsappSuppressionsList() {
  // address matches one complete address exactly; a partial number returns nothing.
  const suppressions = await bird.whatsapp.suppressions.list({ address: "+15550001234" });
  for (const suppression of suppressions.data ?? []) {
    console.log(suppression.address, suppression.waba ?? "every account");
  }
}

export async function whatsappSuppressionsGet() {
  // Resolves a record that has already ended, which the list leaves out.
  const suppression = await bird.whatsapp.suppressions.get("was_01krdgeqcxet5s7t44vh8rt9mg");
  console.log(suppression.reason, suppression.ended_at ?? "still in force");
}

export async function whatsappCallingPermissionsList() {
  // A live permission means the contact agreed to calls from that number. An empty page
  // only means none matches this identifier: try their other one (phone number or BSUID)
  // before asking again.
  const permissions = await bird.whatsapp.callingPermissions.list({
    from: "+15550001234", // your WhatsApp number
    to: "+15550001111", // the contact's phone number or BSUID
  });
  for (const permission of permissions.data ?? []) {
    console.log(permission.id, permission.is_permanent ? "permanent" : permission.expires_at);
  }
}

export async function whatsappCallingPermissionsGet() {
  // A rejected, withdrawn or expired permission is not found.
  const permission = await bird.whatsapp.callingPermissions.get("wacp_01kc3m9z7ffqsv5d0c4cwg8xhn");
  console.log(permission.to.phone_number ?? permission.to.bsuid, permission.expires_at ?? "permanent");
}

export async function whatsappSuppressionsAdd() {
  // Omit waba to block the address for the whole workspace, whichever account
  // sends. With it, your other accounts keep reaching them, and the same
  // address for two accounts is two records.
  const suppression = await bird.whatsapp.suppressions.add({
    address: "+15550001234",
    waba: "102290129340398",
  });
  console.log(suppression.id, suppression.applies_to);
}

export async function whatsappSuppressionsRemove() {
  // Only a manual suppression can be ended; a recipient's own opt-out is
  // theirs to reverse. The record is kept and still reads back by id.
  await bird.whatsapp.suppressions.remove("was_01krdgeqcxet5s7t44vh8rt9mg");
}

export async function whatsappAgentsNotificationsCreate() {
  // The agent decides whether and how to tell the contact. The answer reads
  // accepted; read it back to see whether the agent acted on it.
  const notification = await bird.whatsapp.agents.notifications.create({
    from: "+13124495648",
    to: "+14155551234",
    name: "order_shipped",
    description: "Order 88213 left the warehouse and arrives on Thursday.",
    payload: JSON.stringify({ order_id: "88213", carrier: "ACME Courier" }),
  });
  console.log(notification.id, notification.status);
}

export async function whatsappAgentsNotificationsList() {
  const notifications = await bird.whatsapp.agents.notifications.list({
    from: "+13124495648",
    status: "skipped",
  });
  for (const notification of notifications.data ?? []) {
    console.log(notification.name, notification.skipped_reason);
  }
}

export async function whatsappAgentsNotificationsGet() {
  // A notification still on its way to WhatsApp is not readable yet, so a read
  // straight after create can throw a not-found error.
  const notification = await bird.whatsapp.agents.notifications.get("waan_01krdgeqcxet5s7t44vh8rt9m7");
  console.log(notification.status, notification.skipped_reason ?? notification.error?.description);
}

export async function whatsappConversationsList() {
  const conversations = await bird.whatsapp.conversations.list({
    inbox_status: "open",
    control: "bird",
    assigned_to: "unassigned",
  });
  for (const conversation of conversations.data ?? []) {
    console.log(conversation.id, conversation.unread_count, conversation.service_window?.status);
  }
}

export async function whatsappConversationsGet() {
  const conversation = await bird.whatsapp.conversations.get("wacv_01krdgeqcxet5s7t44vh8rt9mg");
  console.log(conversation.control, conversation.assigned_to, conversation.labels);
}

export async function whatsappConversationsUpdate() {
  // labels replaces the whole set, so send every label to keep.
  const conversation = await bird.whatsapp.conversations.update("wacv_01krdgeqcxet5s7t44vh8rt9mg", {
    assigned_to: "usr_01krdgeqcxet5s7t44vh8rt9mg",
    labels: ["billing", "vip"],
    inbox_status: "resolved",
  });
  console.log(conversation.inbox_status);
}

export async function whatsappConversationsListEvents() {
  const events = await bird.whatsapp.conversations.listEvents("wacv_01krdgeqcxet5s7t44vh8rt9mg");
  for (const event of events.data ?? []) {
    console.log(event.created_at, event.type, event.summary);
  }
}

export async function whatsappConversationsListMessages() {
  const messages = await bird.whatsapp.conversations.listMessages("wacv_01krdgeqcxet5s7t44vh8rt9mg", {
    direction: "inbound",
  });
  for (const message of messages.data ?? []) {
    console.log(message.id, message.created_at);
  }
}

export async function whatsappConversationsGetMessage() {
  const message = await bird.whatsapp.conversations.getMessage(
    "wacv_01krdgeqcxet5s7t44vh8rt9mg",
    "wam_01krdgeqcxet5s7t44vh8rt9mg",
  );
  console.log(message.direction, message.status);
}
