import type { Profile } from "@/lib/resume/profile";
import type { TemplateKey } from "@/lib/resume/types";

export type PortfolioSectionKey = "about" | "experience" | "skills" | "projects" | "contact";
export type PortfolioVisibility = Record<PortfolioSectionKey, boolean>;

export type PublicProfile = Pick<
  Profile,
  | "name"
  | "headline"
  | "summary"
  | "experience"
  | "projects"
  | "education"
  | "skills"
  | "location"
  | "email"
  | "phone"
  | "website"
  | "linkedin"
  | "github"
>;

export type PublicResume = {
  id: string;
  title: string;
  targetRole: string;
  template: TemplateKey;
  profile: Profile;
};

export type PortfolioConfig = {
  profile: PublicProfile;
  resumes: PublicResume[];
  visibility: PortfolioVisibility;
};

export type PublishedPortfolio = {
  username: string;
  publishedAt: string;
  config: PortfolioConfig;
};
