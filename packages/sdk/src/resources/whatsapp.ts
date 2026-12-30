// `bird.whatsapp` — the WhatsApp channel: send WhatsApp messages and read their
// status and events.

import { createWhatsAppMessage } from "../generated/sdk.gen.js";
import type {
  WhatsAppMessageSendRequest,
  WhatsAppMessage,
} from "../generated/types.gen.js";
import { Resource } from "./base.js";
import { WhatsappResourceBase } from "./whatsapp.gen.js";
import { WhatsappStatsResource } from "./whatsappStats.js";
import { WhatsappMessagesResource } from "./whatsappMessages.js";
import { WhatsappReactionResource } from "./whatsappReaction.gen.js";
import { WhatsappTemplatesResource } from "./whatsappTemplates.js";
import { WhatsappGroupsResource } from "./whatsappGroups.js";
import { WhatsappNumbersResource } from "./whatsappNumbers.js";
import { WhatsappBusinessAccountsResource } from "./whatsappBusinessAccounts.gen.js";
import { WhatsappKeywordRulesResource } from "./whatsappKeywordRules.gen.js";
import { WhatsappSuppressionsResource } from "./whatsappSuppressions.gen.js";
import { WhatsappCallingPermissionsResource } from "./whatsappCallingPermissions.gen.js";
import { WhatsappAgentsResource } from "./whatsappAgents.js";
import { WhatsappConversationsResource } from "./whatsappConversations.gen.js";
import { WhatsappFilesResource } from "./whatsappFiles.js";
import type { APIPromise, RequestOptions } from "../core/result.js";

/** Body for `bird.whatsapp.send` — a template send, or one free-form content arm. */
export type WhatsappSendParams = WhatsAppMessageSendRequest;

export class WhatsappResource extends WhatsappResourceBase {
  /** Aggregate statistics over the workspace's WhatsApp traffic. */
  readonly stats: WhatsappStatsResource;
  /** Subresources of one message — `bird.whatsapp.messages.media(...)`. */
  readonly messages: WhatsappMessagesResource;

  /** The workspace's template registry — `bird.whatsapp.templates.list(...)`. */
  readonly templates: WhatsappTemplatesResource;

  readonly groups: WhatsappGroupsResource;

  readonly reaction: WhatsappReactionResource;

  readonly numbers: WhatsappNumbersResource;

  readonly businessAccounts: WhatsappBusinessAccountsResource;

  readonly keywordRules: WhatsappKeywordRulesResource;

  readonly suppressions: WhatsappSuppressionsResource;

  /** Contacts' live permissions for your numbers to call them — `bird.whatsapp.callingPermissions.list(...)`. */
  readonly callingPermissions: WhatsappCallingPermissionsResource;

  readonly agents: WhatsappAgentsResource;

  readonly conversations: WhatsappConversationsResource;

  /** Files stored to send by `file_id` — `bird.whatsapp.files.create(...)`. */
  readonly files: WhatsappFilesResource;

  constructor(
    core: ConstructorParameters<typeof Resource>[0],
    client: ConstructorParameters<typeof Resource>[1],
  ) {
    super(core, client);
    this.stats = new WhatsappStatsResource(core, client);
    this.messages = new WhatsappMessagesResource(core, client);
    this.templates = new WhatsappTemplatesResource(core, client);
    this.groups = new WhatsappGroupsResource(core, client);
    this.reaction = new WhatsappReactionResource(core, client);
    this.numbers = new WhatsappNumbersResource(core, client);
    this.businessAccounts = new WhatsappBusinessAccountsResource(core, client);
    this.keywordRules = new WhatsappKeywordRulesResource(core, client);
    this.suppressions = new WhatsappSuppressionsResource(core, client);
    this.callingPermissions = new WhatsappCallingPermissionsResource(core, client);
    this.agents = new WhatsappAgentsResource(core, client);
    this.conversations = new WhatsappConversationsResource(core, client);
    this.files = new WhatsappFilesResource(core, client);
  }

  /**
   * Send one message, carrying exactly one kind of content: a template, or
   * free-form `text`, `image`, `video`, `audio`, `sticker`, `document`,
   * `location`, `contact_cards` or `interactive` — the last being the arm that
   * gives the recipient something to tap: reply buttons, a list menu, a link
   * button, media cards, a call button, or a request for their location,
   * contact details or permission to call.
   * `contact_cards` sends up to five contact cards: a card's `name` needs
   * `formatted_name` plus at least one other part, and a `phone_number` in
   * E.164 earns the card a button that opens a chat. Set
   * `in_reply_to_message_id` to quote an earlier message from the same
   * conversation. Media takes a public `url` or the `file_id` of a file
   * stored with `bird.whatsapp.files.create`. Every send but a Bird-managed
   * template needs `from`, a number this workspace owns. The result is
   * `accepted`, not yet delivered — read it back with `get` to confirm.
   *
   * @example
   * const msg = await bird.whatsapp.send({
   *   to: "+15551234567",
   *   template: {
   *     slug: "bird_otp",
   *     parameters: { code: "123456" },
   *   },
   * });
   * console.log(msg.id, msg.status);
   */
  send(
    params: WhatsappSendParams,
    options?: RequestOptions,
  ): APIPromise<WhatsAppMessage> {
    return this.call<WhatsAppMessage>("POST", options, ({ signal, headers }) =>
      createWhatsAppMessage({
        client: this.client,
        body: params,
        headers,
        signal,
      }),
    );
  }
}
