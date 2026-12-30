// `bird.whatsapp.numbers` — the WhatsApp numbers this workspace can send from.
// The operations are generated on the base; this parent nests the business profile
// and the calling settings under a number, so a caller reaches them at
// `bird.whatsapp.numbers.profile` and `bird.whatsapp.numbers.calling` rather than
// through more top-level resources.

import { Resource } from "./base.js";
import { WhatsappNumbersResourceBase } from "./whatsappNumbers.gen.js";
import { WhatsappNumbersCallingResource } from "./whatsappNumbersCalling.gen.js";
import { WhatsappNumbersProfileResource } from "./whatsappNumbersProfile.gen.js";

export class WhatsappNumbersResource extends WhatsappNumbersResourceBase {
  readonly profile: WhatsappNumbersProfileResource;
  readonly calling: WhatsappNumbersCallingResource;

  constructor(
    core: ConstructorParameters<typeof Resource>[0],
    client: ConstructorParameters<typeof Resource>[1],
  ) {
    super(core, client);
    this.profile = new WhatsappNumbersProfileResource(core, client);
    this.calling = new WhatsappNumbersCallingResource(core, client);
  }
}
