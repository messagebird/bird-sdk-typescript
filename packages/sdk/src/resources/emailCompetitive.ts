import { Resource } from "./base.js";
import { EmailCompetitiveResourceBase } from "./emailCompetitive.gen.js";
import { EmailCompetitiveBrandsResource } from "./emailCompetitiveBrands.gen.js";
import { EmailCompetitiveDeclarationResource } from "./emailCompetitiveDeclaration.gen.js";
import { EmailCompetitiveExploreResource } from "./emailCompetitiveExplore.js";
import { EmailCompetitiveWatchlistResource } from "./emailCompetitiveWatchlist.js";

export class EmailCompetitiveResource extends EmailCompetitiveResourceBase {
  readonly brands: EmailCompetitiveBrandsResource;
  readonly declaration: EmailCompetitiveDeclarationResource;
  readonly explore: EmailCompetitiveExploreResource;
  readonly watchlist: EmailCompetitiveWatchlistResource;

  constructor(...args: ConstructorParameters<typeof Resource>) {
    super(...args);
    this.brands = new EmailCompetitiveBrandsResource(...args);
    this.declaration = new EmailCompetitiveDeclarationResource(...args);
    this.explore = new EmailCompetitiveExploreResource(...args);
    this.watchlist = new EmailCompetitiveWatchlistResource(...args);
  }
}
