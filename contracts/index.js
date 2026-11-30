/** Framework-independent values shared by API validation and the browser. */
export const PROJECT_CATEGORIES = Object.freeze([
  'fullstack', 'relative-low-level', 'low-level', 'backend', 'frontend', 'devops', 'ai',
]);

export const CONTACT_FIELD_LIMITS = Object.freeze({ name: 120, email: 254, subject: 200, message: 10_000 });
export const CONTACT_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function contactFieldError(field, input) {
  if (typeof input !== 'string' || !input.trim()) return 'required';
  if (input.trim().length > CONTACT_FIELD_LIMITS[field]) return 'tooLong';
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(input) ||
      (field !== 'message' && /[\r\n]/.test(input)) ||
      (field === 'email' && !CONTACT_EMAIL_PATTERN.test(input.trim()))) return 'invalid';
  return undefined;
}
