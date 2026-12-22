import { EsimOrdersResourceBase } from "./esimOrders.gen.js";
import { EsimOrdersBatchesResource } from "./esimOrdersBatches.gen.js";

export class EsimOrdersResource extends EsimOrdersResourceBase {
  readonly batches: EsimOrdersBatchesResource;

  constructor(...args: ConstructorParameters<typeof EsimOrdersResourceBase>) {
    super(...args);
    this.batches = new EsimOrdersBatchesResource(...args);
  }
}
