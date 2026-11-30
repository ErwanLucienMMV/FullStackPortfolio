import { BadRequestException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { CONTACT_FIELD_LIMITS as FIELD_LIMITS, contactFieldError } from '@portfolio/contracts';
import type { ContactMessage } from '@portfolio/contracts';
import { DependencyFailure, failureDetails } from '../diagnostics';
export type { ContactMessage } from '@portfolio/contracts';

export function contactMessage(value: unknown): ContactMessage {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
    Object.keys(value).some(key => !Object.hasOwn(FIELD_LIMITS, key))) {
    throw new BadRequestException('Expected name, email, subject, and message');
  }
  const body = value as Record<string, unknown>;
  const result = {} as ContactMessage;
  const errors: string[] = [];
  for (const key of Object.keys(FIELD_LIMITS) as (keyof ContactMessage)[]) {
    const input = body[key];
    if (contactFieldError(key, input)) {
      errors.push(`${key} must be a nonempty string of at most ${FIELD_LIMITS[key]} characters`);
    } else {
      result[key] = (input as string).trim();
    }
  }
  if (errors.length) throw new BadRequestException(errors);
  return result;
}

@Injectable()
export class ContactService {
  private readonly logger = new Logger(ContactService.name);

  async submit(body: unknown): Promise<void> {
    const message = contactMessage(body);
    const destination = process.env.CONTACT_WEBHOOK_URL;
    if (!destination) {
      this.logger.warn({ event: 'contact_delivery_failed', reason: 'not_configured' });
      throw new ServiceUnavailableException('Contact delivery is not configured');
    }
    try {
      const url = new URL(destination);
      const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
      if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) || url.username || url.password || url.hash) {
        throw new DependencyFailure('invalid_destination');
      }
      const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' };
      if (process.env.CONTACT_WEBHOOK_TOKEN) headers.Authorization = `Bearer ${process.env.CONTACT_WEBHOOK_TOKEN}`;
      const response = await fetch(url, {
        method: 'POST', headers, body: JSON.stringify(message),
        signal: AbortSignal.timeout(10_000), redirect: 'error',
      });
      await response.body?.cancel();
      if (!response.ok) throw new DependencyFailure('webhook_rejected', response.status);
    } catch (error) {
      this.logger.warn({ event: 'contact_delivery_failed', ...failureDetails(error) });
      throw new ServiceUnavailableException('Contact delivery is temporarily unavailable');
    }
  }
}
