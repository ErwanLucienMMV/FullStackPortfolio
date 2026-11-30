/** Only deliberately safe categories reach logs; never serialize upstream errors. */
export class DependencyFailure extends Error {
  constructor(readonly reason: string, readonly status?: number) {
    super(reason);
  }
}

export function failureDetails(error: unknown): { reason: string; status?: number } {
  if (error instanceof DependencyFailure) return { reason: error.reason, status: error.status };
  if (error instanceof SyntaxError) return { reason: 'invalid_json' };
  if (error instanceof Error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code && ['ENOENT', 'EACCES', 'EPERM', 'EIO', 'ENOTDIR', 'EMFILE', 'ECONNREFUSED', 'ECONNRESET'].includes(code)) {
      return { reason: code };
    }
    if (['AbortError', 'TimeoutError'].includes(error.name)) return { reason: 'timeout_or_cancelled' };
    if (error instanceof TypeError) return { reason: 'transport_or_invalid_configuration' };
  }
  return { reason: 'invalid_response_or_dependency_failure' };
}
