// Public links should use the host with the compatible certificate. If the SPA is still opened
// from its workers.dev mirror, share the matching Pages project instead (same route, same API).
export function publicOrigin(): string {
  const { protocol, hostname, origin } = window.location;
  if (hostname.endsWith('.workers.dev')) {
    const worker = hostname.split('.')[0];
    if (worker) return `${protocol}//${worker}.pages.dev`;
  }
  return origin;
}
