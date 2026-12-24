// A simple brake on runaway use of paid or limited APIs.
// It is per server instance, so it is not enough on its own for a public site.
const WINDOW_MS = 10 * 60 * 1000;

export function rateLimiter(limit: number) {
  const hits = new Map<string, number[]>();
  return (request: Request) => {
    const caller = request.headers.get('x-forwarded-for') ?? 'local';
    const now = Date.now();
    const recent = (hits.get(caller) ?? []).filter((t) => now - t < WINDOW_MS);
    recent.push(now);
    hits.set(caller, recent);
    return recent.length > limit;
  };
}
