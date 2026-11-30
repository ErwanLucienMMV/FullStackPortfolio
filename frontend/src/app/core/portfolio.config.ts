import { InjectionToken } from '@angular/core';
import { deployment } from './deployment';

export interface PortfolioConfig {
  source: 'fixtures' | 'api';
  apiBaseUrl: string;
  githubUrl: string | null;
  linkedinUrl: string | null;
}

// Pages uses the backend's exported content; the server deployment uses the API.
export const PORTFOLIO_CONFIG = new InjectionToken<PortfolioConfig>('PORTFOLIO_CONFIG', {
  providedIn: 'root',
  factory: () => ({
    source: deployment.static ? 'fixtures' : 'api',
    apiBaseUrl: '/api',
    githubUrl: 'https://github.com/ErwanLucienMMV',
    linkedinUrl: 'https://www.linkedin.com/in/erwan-maigne-montamat/',
  }),
});
