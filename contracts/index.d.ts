export const PROJECT_CATEGORIES: readonly ['fullstack', 'relative-low-level', 'low-level', 'backend', 'frontend', 'devops', 'ai'];
export type ProjectCategory = typeof PROJECT_CATEGORIES[number];
export type ContentLocale = 'fr' | 'en';

export interface ProjectImage {
  url: string;
  alt: string;
  width: number;
  height: number;
}
export interface ProjectCaseStudy {
  summary: string;
  architecture: readonly string[];
  contributions: readonly string[];
  repositoryUrl?: string;
  diagramUrl?: string;
  reflection?: string;
}
export interface Project {
  id: string;
  name: string;
  repositoryUrl?: string;
  categories: readonly ProjectCategory[];
  description: string;
  type: 'school' | 'personal' | 'professional';
  technologies: readonly string[];
  featured?: boolean;
  image?: ProjectImage;
  caseStudy?: ProjectCaseStudy;
}
export type JourneyKind = 'experience' | 'education' | 'project' | 'goal';
export interface JourneyHighlight {
  id: string;
  title: string;
  description: string;
  technologies: readonly string[];
}
export interface JourneySection {
  title: string;
  description: string;
  highlights?: readonly JourneyHighlight[];
  topics?: readonly string[];
}
export interface JourneyEntry {
  id: string;
  kind: JourneyKind;
  period: string;
  title: string;
  description: string;
  details: readonly string[];
  section?: JourneySection;
}
export interface TechnicalSkill {
  id: string;
  name: string;
  rating: number | null;
  certifications: readonly string[];
  contexts: readonly string[];
}
export interface PublicDocument {
  url: string;
  filename: string;
}
export interface PortfolioDocuments {
  resumePdf: PublicDocument | null;
  resumeDocx: PublicDocument | null;
  portfolioPdf: PublicDocument | null;
}
export interface ContactMessage {
  name: string;
  email: string;
  subject: string;
  message: string;
}
export type ContactFieldError = 'required' | 'tooLong' | 'invalid';
export const CONTACT_FIELD_LIMITS: Readonly<Record<keyof ContactMessage, number>>;
export const CONTACT_EMAIL_PATTERN: RegExp;
export function contactFieldError(field: keyof ContactMessage, input: unknown): ContactFieldError | undefined;
export interface GithubStats {
  publicRepositories: number;
  contributions: number;
  mainLanguages: readonly string[];
}
export interface GithubLanguageDistribution {
  username: string;
  repositories: readonly string[];
  totalBytes: number;
  languages: readonly { name: string; bytes: number; percentage: number }[];
  updatedAt: string;
}
