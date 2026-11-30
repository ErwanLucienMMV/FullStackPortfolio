export type { Project, ProjectCaseStudy, ProjectCategory, ProjectImage, JourneyEntry, JourneyHighlight, JourneyKind, JourneySection, TechnicalSkill, PublicDocument, PortfolioDocuments, ContactMessage, GithubStats, GithubLanguageDistribution } from '@portfolio/contracts';

export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error' };
