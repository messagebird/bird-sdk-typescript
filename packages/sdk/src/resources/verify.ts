import { Resource } from "./base.js";
import { VerifyVerificationsResource } from "./verifyVerifications.gen.js";
import { VerifyFlashCallsResourceBase } from "./verifyFlashCalls.gen.js";
import { VerifyFlashCallsSettingsResource } from "./verifyFlashCallsSettings.gen.js";

export class VerifyFlashCallsResource extends VerifyFlashCallsResourceBase {
  readonly settings: VerifyFlashCallsSettingsResource;
  constructor(...args: ConstructorParameters<typeof Resource>) {
    super(...args);
    this.settings = new VerifyFlashCallsSettingsResource(...args);
  }
}

/** Passcode and Flash Call verification operations. */
export class VerifyResource {
  readonly verifications: VerifyVerificationsResource;
  readonly flashCalls: VerifyFlashCallsResource;
  constructor(...args: ConstructorParameters<typeof Resource>) {
    this.verifications = new VerifyVerificationsResource(...args);
    this.flashCalls = new VerifyFlashCallsResource(...args);
  }
}
