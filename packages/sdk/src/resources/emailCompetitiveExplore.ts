import { Resource } from "./base.js";
import { EmailCompetitiveExploreResourceBase } from "./emailCompetitiveExplore.gen.js";
import { EmailCompetitiveExploreBrandsResource } from "./emailCompetitiveExploreBrands.gen.js";
import { EmailCompetitiveExploreCampaignsResource } from "./emailCompetitiveExploreCampaigns.gen.js";
import { EmailCompetitiveExploreCompaniesBrandsResource } from "./emailCompetitiveExploreCompaniesBrands.gen.js";
import { EmailCompetitiveExploreDomainsCampaignsResource } from "./emailCompetitiveExploreDomainsCampaigns.gen.js";
import { EmailCompetitiveExploreDomainsCompetingAudiencesResource } from "./emailCompetitiveExploreDomainsCompetingAudiences.gen.js";
import { EmailCompetitiveExploreDomainsMeasuresResource } from "./emailCompetitiveExploreDomainsMeasures.gen.js";
import { EmailCompetitiveExploreDomainsOverlapResource } from "./emailCompetitiveExploreDomainsOverlap.gen.js";
import { EmailCompetitiveExploreIndustriesBrandsResource } from "./emailCompetitiveExploreIndustriesBrands.gen.js";
import { EmailCompetitiveExploreIpRangesIpsResource } from "./emailCompetitiveExploreIpRangesIps.gen.js";
import { EmailCompetitiveExploreIpRangesTotalResource } from "./emailCompetitiveExploreIpRangesTotal.gen.js";
import { EmailCompetitiveExploreIpsResource } from "./emailCompetitiveExploreIps.gen.js";

/** A panel company's sub-resources — `bird.email.competitive.explore.companies.brands.list(...)`. */
export class EmailCompetitiveExploreCompaniesResource {
  readonly brands: EmailCompetitiveExploreCompaniesBrandsResource;

  constructor(...args: ConstructorParameters<typeof Resource>) {
    this.brands = new EmailCompetitiveExploreCompaniesBrandsResource(...args);
  }
}

/** A domain's charged reads — `bird.email.competitive.explore.domains.measures.get(...)`, `.campaigns.list(...)`, `.overlap.get(...)` and `.competingAudiences.get(...)`. */
export class EmailCompetitiveExploreDomainsResource {
  readonly campaigns: EmailCompetitiveExploreDomainsCampaignsResource;
  readonly competingAudiences: EmailCompetitiveExploreDomainsCompetingAudiencesResource;
  readonly measures: EmailCompetitiveExploreDomainsMeasuresResource;
  readonly overlap: EmailCompetitiveExploreDomainsOverlapResource;

  constructor(...args: ConstructorParameters<typeof Resource>) {
    this.campaigns = new EmailCompetitiveExploreDomainsCampaignsResource(...args);
    this.competingAudiences = new EmailCompetitiveExploreDomainsCompetingAudiencesResource(...args);
    this.measures = new EmailCompetitiveExploreDomainsMeasuresResource(...args);
    this.overlap = new EmailCompetitiveExploreDomainsOverlapResource(...args);
  }
}

/** A panel industry's sub-resources — `bird.email.competitive.explore.industries.brands.list(...)`. */
export class EmailCompetitiveExploreIndustriesResource {
  readonly brands: EmailCompetitiveExploreIndustriesBrandsResource;

  constructor(...args: ConstructorParameters<typeof Resource>) {
    this.brands = new EmailCompetitiveExploreIndustriesBrandsResource(...args);
  }
}

/** An IPv4 range's charged reads — `bird.email.competitive.explore.ipRanges.total.get(...)` and `.ips.list(...)`. */
export class EmailCompetitiveExploreIpRangesResource {
  readonly total: EmailCompetitiveExploreIpRangesTotalResource;
  readonly ips: EmailCompetitiveExploreIpRangesIpsResource;

  constructor(...args: ConstructorParameters<typeof Resource>) {
    this.total = new EmailCompetitiveExploreIpRangesTotalResource(...args);
    this.ips = new EmailCompetitiveExploreIpRangesIpsResource(...args);
  }
}

export class EmailCompetitiveExploreResource extends EmailCompetitiveExploreResourceBase {
  readonly brands: EmailCompetitiveExploreBrandsResource;
  readonly campaigns: EmailCompetitiveExploreCampaignsResource;
  readonly companies: EmailCompetitiveExploreCompaniesResource;
  readonly domains: EmailCompetitiveExploreDomainsResource;
  readonly industries: EmailCompetitiveExploreIndustriesResource;
  readonly ips: EmailCompetitiveExploreIpsResource;
  readonly ipRanges: EmailCompetitiveExploreIpRangesResource;

  constructor(...args: ConstructorParameters<typeof Resource>) {
    super(...args);
    this.brands = new EmailCompetitiveExploreBrandsResource(...args);
    this.campaigns = new EmailCompetitiveExploreCampaignsResource(...args);
    this.companies = new EmailCompetitiveExploreCompaniesResource(...args);
    this.domains = new EmailCompetitiveExploreDomainsResource(...args);
    this.industries = new EmailCompetitiveExploreIndustriesResource(...args);
    this.ips = new EmailCompetitiveExploreIpsResource(...args);
    this.ipRanges = new EmailCompetitiveExploreIpRangesResource(...args);
  }
}
