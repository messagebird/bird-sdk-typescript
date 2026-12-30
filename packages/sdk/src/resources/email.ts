import { EmailCompetitiveResource } from "./emailCompetitive.js";
import { EmailInboxInsightsResource } from "./emailInboxInsights.js";
import { EmailSeedingResource } from "./emailSeeding.js";
// `bird.email` — the email channel: send email messages and read their delivery status.

import {
  cancelEmailMessage,
  createEmailMessage,
  createEmailMessageBatch,
  getEmailMessage,
  listEmailMessages,
} from "../generated/sdk.gen.js";
import type {
  EmailMessage,
  EmailMessageBatchRequest,
  EmailMessageBatchResponse,
  EmailMessageSendRequest,
  ListEmailMessagesData,
} from "../generated/types.gen.js";
import { Resource } from "./base.js";
import { EmailResourceBase } from "./email.gen.js";
import { withDefaults } from "./emailDefaults.js";
import type {
  EmailChannelDefaults,
  EmailSend,
  EmailSendBatch,
} from "./emailDefaults.js";
import { EmailStatsResource } from "./emailStats.gen.js";
import { EmailTopicsResource } from "./emailTopics.gen.js";
import { EmailMailboxesResource } from "./emailMailboxes.js";
import { EmailThreadsResource } from "./emailThreads.js";
import { EmailTemplatesResource } from "./emailTemplates.js";
import { EmailBlocksResource } from "./emailBlocks.js";
import type {
  APIPromise,
  PaginatedPromise,
  RequestOptions,
} from "../core/result.js";

/** An email message with aggregate delivery status. */
export type { EmailMessage };
/** Body for `bird.email.send`. */
export type EmailSendParams = EmailMessageSendRequest;
/** Body for `bird.email.sendBatch`. Contains send params validated as a unit. */
export type EmailSendBatchParams = EmailMessageBatchRequest;
/** Result of `bird.email.sendBatch`. Contains one accepted item per submitted message. */
export type EmailSendBatchResult = EmailMessageBatchResponse;
/** Filters and cursor params for `bird.email.list`. */
export type EmailListQuery = NonNullable<ListEmailMessagesData["query"]>;
export type {
  EmailChannelDefaults,
  EmailSend,
  EmailSendBatch,
} from "./emailDefaults.js";

export class EmailResource<
  D extends EmailChannelDefaults | undefined = undefined,
> extends EmailResourceBase {
  #defaults?: D;
  readonly competitive: EmailCompetitiveResource;
  readonly inboxInsights: EmailInboxInsightsResource;

  /** Automatic email seeding — `bird.email.seeding.settings.get()`, `.runs.list(...)`, … */
  readonly seeding: EmailSeedingResource;

  /** Email statistics — `bird.email.stats.summary(...)`, `.daily(...)`, `.byTag(...)`, … */
  readonly stats: EmailStatsResource;

  /** Marketing email topics — `bird.email.topics.list(...)`, `.create(...)`, `.archive(...)`, … */
  readonly topics: EmailTopicsResource;

  /** Durable agent mailboxes — `bird.email.mailboxes.list(...)`, `.create(...)`, … */
  readonly mailboxes: EmailMailboxesResource;

  /** Conversations across every mailbox — `bird.email.threads.list(...)`, `.get(...)`, … */
  readonly threads: EmailThreadsResource;

  /** Reusable templates — `bird.email.templates.list(...)`, `.create(...)`, `.versions.submit(...)`, … */
  readonly templates: EmailTemplatesResource;

  /** Reusable sections templates link — `bird.email.blocks.list(...)`, `.publish(...)`, `.languages.set(...)`, … */
  readonly blocks: EmailBlocksResource;

  constructor(
    core: ConstructorParameters<typeof Resource>[0],
    client: ConstructorParameters<typeof Resource>[1],
    defaults?: D,
  ) {
    super(core, client);
    this.#defaults = defaults;
    this.competitive = new EmailCompetitiveResource(core, client);
    this.inboxInsights = new EmailInboxInsightsResource(core, client);
    this.seeding = new EmailSeedingResource(core, client);
    this.stats = new EmailStatsResource(core, client);
    this.topics = new EmailTopicsResource(core, client);
    this.mailboxes = new EmailMailboxesResource(core, client, defaults);
    this.threads = new EmailThreadsResource(core, client);
    this.templates = new EmailTemplatesResource(core, client);
    this.blocks = new EmailBlocksResource(core, client);
  }

  /**
   * Send an email message. Resolves once the message is accepted for delivery
   * (the API's 202). Throws on failure — a 422 (unverified sender, all
   * recipients suppressed, validation) is a `BirdValidationError`. Fields set as
   * channel defaults may be omitted (per-send value wins).
   *
   * @example Send a message
   * const msg = await bird.email.send({
   *   from: { email: "onboarding@messagebird.dev", name: "Bird" },
   *   to: ["delivered@messagebird.dev"],
   *   subject: "Hello from Bird",
   *   html: "<p>My first Bird email.</p>",
   * });
   * console.log(msg.id, msg.status); // "em_…", "accepted"
   *
   * @example Send a published template instead of inline content
   * const msg = await bird.email.send({
   *   from: { email: "onboarding@messagebird.dev", name: "Bird" },
   *   to: ["delivered@messagebird.dev"],
   *   category: "transactional",
   *   template: {
   *     slug: "welcome-email",
   *     parameters: { first_name: "Jane" },
   *   },
   * });
   * console.log(msg.id, msg.status);
   *
   * @example Sending to the sandbox bounce address, which hard-bounces every time
   * const msg = await bird.email.send({
   *   from: { email: "onboarding@messagebird.dev", name: "Bird" },
   *   to: ["bounce+signup-flow@messagebird.dev"],
   *   subject: "Sandbox bounce test",
   *   html: "<p>This message will hard-bounce.</p>",
   *   tags: [{ name: "flow", value: "signup" }],
   *   metadata: { test_run: "docs-capture-1" },
   * });
   * console.log(msg.id, msg.status); // "em_…", "accepted"
   *
   * @example A richer send — cc/bcc, reply-to, tags, metadata, click-tracking off, and an idempotency key (safe to retry; the server dedupes)
   * await bird.email.send(
   *   {
   *     from: "hello@acme.com",
   *     to: ["a@example.com", "b@example.com"],
   *     cc: ["manager@example.com"],
   *     reply_to: ["support@acme.com"],
   *     subject: "Your March invoice",
   *     html: "<p>Attached.</p>",
   *     tags: [{ name: "category", value: "billing" }],
   *     metadata: { invoice_id: "inv_123" },
   *     track_clicks: false,
   *   },
   *   { idempotencyKey: "invoice-march/cust_1" },
   * );
   *
   * @example Branch on the typed error hierarchy
   * import { BirdRateLimitError, BirdValidationError, BirdAPIError } from "@messagebird/sdk";
   *
   * try {
   *   await bird.email.send({
   *     from: { email: "onboarding@messagebird.dev", name: "Bird" },
   *     to: ["delivered@messagebird.dev"],
   *     subject: "Hello from Bird",
   *     html: "<p>My first Bird email.</p>",
   *   });
   * } catch (err) {
   *   if (err instanceof BirdRateLimitError) console.log(`rate limited; retry in ${err.retryAfter}s`);
   *   else if (err instanceof BirdValidationError) console.error(err.details);
   *   else if (err instanceof BirdAPIError) console.error(err.code, err.requestId);
   *   else throw err;
   * }
   *
   * @example Errors as values with `.safe()`
   * const { data, error } = await bird.email
   *   .send({
   *     from: { email: "onboarding@messagebird.dev", name: "Bird" },
   *     to: ["delivered@messagebird.dev"],
   *     subject: "Hello from Bird",
   *     html: "<p>My first Bird email.</p>",
   *   })
   *   .safe();
   * if (error) console.error(error.message);
   * else console.log(data.id);
   */
  send(
    params: EmailSend<D>,
    options?: RequestOptions,
  ): APIPromise<EmailMessage> {
    // EmailSend<D> guarantees the caller supplied every field not covered by a
    // default, so the merge is a complete EmailSendParams. TS can't reprove that
    // through withDefaults, so the assertion is necessary here.
    const body = withDefaults(this.#defaults, params) as EmailSendParams;
    return this.call<EmailMessage>("POST", options, ({ signal, headers }) =>
      createEmailMessage({ client: this.client, body, headers, signal }),
    );
  }

  /**
   * Send a batch of up to 100 independent email messages in one request. The
   * batch is validated as a unit — if any item fails validation (unverified
   * sender, all recipients suppressed, field-level errors) the whole batch is
   * rejected with a `BirdValidationError` and nothing is queued. Resolves with
   * one accepted item per submitted message, in submission order, once the batch
   * is accepted (the API's 202). Channel defaults are applied per item, so a
   * field set as a default may be omitted from every item (per-item value wins).
   *
   * Passing a bare array of sends is deprecated — wrap them in
   * `{ messages: [...] }`.
   *
   * @example Send a batch of messages
   * const batch = await bird.email.sendBatch({
   *   messages: [
   *     {
   *       from: { email: "onboarding@messagebird.dev", name: "Bird" },
   *       to: ["alice@example.com"],
   *       subject: "Your receipt",
   *       html: "<p>Thanks, Alice.</p>",
   *     },
   *     {
   *       from: { email: "onboarding@messagebird.dev", name: "Bird" },
   *       to: ["bob@example.com"],
   *       subject: "Your receipt",
   *       html: "<p>Thanks, Bob.</p>",
   *     },
   *   ],
   * });
   * for (const item of batch.data) console.log(item.id, item.status);
   */
  sendBatch(
    params: EmailSendBatch<D> | Array<EmailSend<D>>,
    options?: RequestOptions,
  ): APIPromise<EmailSendBatchResult> {
    const items = Array.isArray(params) ? params : params.messages;
    const body = {
      messages: items.map((item) => withDefaults(this.#defaults, item)),
    } as EmailSendBatchParams;
    return this.call<EmailSendBatchResult>(
      "POST",
      options,
      ({ signal, headers }) =>
        createEmailMessageBatch({ client: this.client, body, headers, signal }),
    );
  }

}
