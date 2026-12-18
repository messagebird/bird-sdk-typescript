import { Resource } from "./base.js";
import { VoiceVerifiedNumbersResource } from "./voiceVerifiedNumbers.gen.js";
import { VoiceDestinationsResource } from "./voiceDestinations.gen.js";
import { VoiceCallsResource } from "./voiceCalls.js";
import { VoiceLegsResource } from "./voiceLegs.js";
import { VoiceNumbersResource } from "./voiceNumbers.gen.js";
import { VoiceSettingsResource } from "./voiceSettings.gen.js";
import { VoiceRingGroupsResource } from "./voiceRingGroups.js";
import { VoiceSessionCredentialsResource } from "./voiceSessionCredentials.gen.js";
import { VoiceSipUsersResource } from "./voiceSipUsers.gen.js";
import { VoiceRegistrationsResource } from "./voiceRegistrations.gen.js";
import { VoiceTrunksResource } from "./voiceTrunks.js";

export class VoiceResource extends Resource {
  readonly legs: VoiceLegsResource;
  readonly trunks: VoiceTrunksResource;
  readonly numbers: VoiceNumbersResource;
  readonly settings: VoiceSettingsResource;
  readonly verifiedNumbers: VoiceVerifiedNumbersResource;
  readonly destinations: VoiceDestinationsResource;
  readonly sessionCredentials: VoiceSessionCredentialsResource;
  readonly calls: VoiceCallsResource;
  readonly ringGroups: VoiceRingGroupsResource;
  readonly sipUsers: VoiceSipUsersResource;
  readonly registrations: VoiceRegistrationsResource;

  constructor(
    core: ConstructorParameters<typeof Resource>[0],
    client: ConstructorParameters<typeof Resource>[1],
  ) {
    super(core, client);
    this.legs = new VoiceLegsResource(core, client);
    this.trunks = new VoiceTrunksResource(core, client);
    this.numbers = new VoiceNumbersResource(core, client);
    this.settings = new VoiceSettingsResource(core, client);
    this.verifiedNumbers = new VoiceVerifiedNumbersResource(core, client);
    this.destinations = new VoiceDestinationsResource(core, client);
    this.sessionCredentials = new VoiceSessionCredentialsResource(core, client);
    this.calls = new VoiceCallsResource(core, client);
    this.ringGroups = new VoiceRingGroupsResource(core, client);
    this.sipUsers = new VoiceSipUsersResource(core, client);
    this.registrations = new VoiceRegistrationsResource(core, client);
  }
}
