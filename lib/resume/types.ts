/** A block of resume content: a heading line followed by supporting lines/bullets. */
export type ResumeEntry = { heading: string; lines: string[] };

/**
 * Presentation-independent resume content. Every template renders this same
 * structure, so switching templates never loses content.
 */
export type ResumeDocument = {
  basics: { name: string; headline: string; contact: string[]; photo: string };
  summary: string;
  experience: ResumeEntry[];
  projects: ResumeEntry[];
  education: ResumeEntry[];
  skills: string[];
};

export type TemplateKey =
  | "minimal"
  | "modern"
  | "executive"
  | "technical"
  | "classic"
  | "ats-plain"
  | "coral-banner"
  | "dev-dark"
  | "executive2"
  | "minimal-serif"
  | "modern-cards"
  | "sidebar"
  | "skill-bars"
  | "swiss-grid"
  | "timeline";
