export type CareerProvider = "greenhouse" | "lever" | "ashby";
export type WorkplaceType = "remote" | "hybrid" | "onsite" | "unknown";

export type CareerSource = {
  id: number;
  companyName: string;
  domain: string;
  careersUrl: string;
  provider: CareerProvider;
  boardId: string;
  isEnabled: boolean;
  lastSyncedAt: string | null;
  lastSuccessfulSyncAt: string | null;
  lastError: string | null;
};

export type NormalizedJob = {
  id: string;
  sourceId: number;
  externalJobId: string;
  title: string;
  company: string;
  location: string | null;
  workplaceType: WorkplaceType;
  employmentType: string | null;
  skills: string[];
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  salaryPeriod: string | null;
  experienceMinYears: number | null;
  experienceMaxYears: number | null;
  postedAt: string | null;
  originalUrl: string;
  description: string | null;
  sourceLabel: string;
  firstSeenAt: string;
  lastCheckedAt: string;
  status: "active" | "possibly_expired" | "expired";
  matchedSkills?: string[];
  isSaved?: boolean;
};

export type SearchFilters = {
  location: string;
  roles: string[];
  technologies: string[];
  experience: string;
  employmentType: string;
  workplaceType: string;
  postedWithin: number | null;
  minSalary: number | null;
  maxSalary: number | null;
  sort: "newest" | "relevance" | "company";
  cursor: number;
  limit: number;
};

export type SearchResponse = {
  items: NormalizedJob[];
  nextCursor: string | null;
  total: number;
  companies: number;
  sourcesChecked: number;
  sourcesWithErrors: number;
  staleSources: number;
  lastUpdatedAt: string | null;
  salaryFilterAvailable: boolean;
  locationSuggestions: string[];
  roleSuggestions: string[];
};
