export type { GithubStats, GithubLanguageDistribution } from '@portfolio/contracts';

export interface RepositorySelection {
  username: string;
  include: string[];
  exclude: string[];
  allow_forks: string[];
  allow_archived: string[];
  top_n: number;
  show_other: boolean;
}

export interface PublicRepository {
  name: string;
  private: boolean;
  fork: boolean;
  archived: boolean;
  default_branch: string;
}
