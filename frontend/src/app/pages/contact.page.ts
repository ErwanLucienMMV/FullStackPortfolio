import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { CONTACT_EMAIL_PATTERN, CONTACT_FIELD_LIMITS, contactFieldError } from '@portfolio/contracts';
import type { ContactFieldError } from '@portfolio/contracts';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TimeoutError, timeout } from 'rxjs';
import { PORTFOLIO_CONFIG } from '../core/portfolio.config';
import { ContactMessage } from '../core/portfolio.models';
import { DocumentPanelComponent } from '../shared/document-panel.component';
import { SkeletonComponent } from '../shared/skeleton.component';
import { LocaleLinks } from '../core/locale-links';

@Component({
  imports: [DocumentPanelComponent, SkeletonComponent],
  templateUrl: './contact.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactPage {
  readonly links = inject(LocaleLinks);
  readonly config = inject(PORTFOLIO_CONFIG);
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  readonly emailPattern = CONTACT_EMAIL_PATTERN;
  readonly limits = CONTACT_FIELD_LIMITS;
  readonly errors = signal<Partial<Record<keyof ContactMessage, ContactFieldError>>>({});
  readonly status = signal<'idle' | 'sending' | 'success' | 'error'>('idle');
  readonly rateLimited = signal(false);
  readonly backendUnavailable = signal(false);

  fieldError(field: keyof ContactMessage): string {
    const error = this.errors()[field];
    if (error === 'tooLong') return $localize`:@@contactTooLong:Maximum : ${this.limits[field]}:MAX_LENGTH: caractères.`;
    if (error === 'invalid' && field !== 'email') return $localize`:@@contactInvalidField:Veuillez saisir une valeur valide, sans caractères de contrôle.`;
    const messages = {
      name: $localize`:@@nameRequired:Veuillez renseigner votre nom.`,
      email: $localize`:@@emailInvalid:Veuillez saisir une adresse email valide.`,
      subject: $localize`:@@subjectRequired:Veuillez renseigner l’objet de votre message.`,
      message: $localize`:@@messageRequired:Veuillez écrire un message.`,
    };
    return messages[field];
  }

  submit(event: Event) {
    event.preventDefault();
    if (this.config.source === 'fixtures' || this.status() === 'sending') return;

    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    const message: ContactMessage = {
      name: String(data.get('name') ?? '').trim(),
      email: String(data.get('email') ?? '').trim(),
      subject: String(data.get('subject') ?? '').trim(),
      message: String(data.get('message') ?? '').trim(),
    };
    const errors = {
      name: contactFieldError('name', message.name),
      email: contactFieldError('email', message.email),
      subject: contactFieldError('subject', message.subject),
      message: contactFieldError('message', message.message),
    };
    this.errors.set(errors);
    this.status.set('idle');
    this.rateLimited.set(false);
    this.backendUnavailable.set(false);
    if (Object.values(errors).some(Boolean)) return;

    this.status.set('sending');
    this.http.post<void>(`${this.config.apiBaseUrl.replace(/\/$/, '')}/contact-form`, message).pipe(
      timeout(15_000),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: () => {
        this.status.set('success');
        form.reset();
      },
      error: (error: unknown) => {
        this.rateLimited.set(error instanceof HttpErrorResponse && error.status === 429);
        this.backendUnavailable.set(error instanceof TimeoutError || (error instanceof HttpErrorResponse &&
          (error.status === 0 || error.status === 404 || error.status >= 500)));
        this.status.set('error');
      },
    });
  }
}
