// Optional bot check (Cloudflare Turnstile). Off until TURNSTILE_SECRET_KEY is set.
export async function human(token: unknown, ip: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret, response: String(token), remoteip: ip }), signal: AbortSignal.timeout(5000) });
    return (await r.json()).success === true;
  } catch { return true; }   // the checker being unreachable must not lose real orders
}
