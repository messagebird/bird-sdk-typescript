// `bird.webhookCallbacks` — manages direct-callback OAuth host allowlist rules.

import { Resource } from "./base.js";
import { WebhookCallbacksOauthHostsResource } from "./webhookCallbacksOauthHosts.gen.js";

/** Direct-callback settings namespace — holds the `oauthHosts` collection. */
export class WebhookCallbacksResource {
  readonly oauthHosts: WebhookCallbacksOauthHostsResource;
  constructor(...args: ConstructorParameters<typeof Resource>) {
    this.oauthHosts = new WebhookCallbacksOauthHostsResource(...args);
  }
}
