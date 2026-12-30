// Sends through Resend. Does nothing until RESEND_API_KEY and EMAIL_FROM are set.
const esc = (s: string) => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
export async function sendEmail(to: string | null | undefined, subject: string, lines: string[]) {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  if (!key || !from || !to || !/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(to)) return;
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to, subject, html: lines.map(l => `<p>${esc(l)}</p>`).join('') }), signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!r?.ok) console.error('Email not sent', r?.status);
}
export const ORDER_EMAIL: Record<string, string> = {
  confirmed: 'Your order is confirmed. We are preparing it for delivery.',
  with_agent: 'Your order has been given to our delivery agent. Please keep your phone close.',
  delivered_paid: 'Your order has been delivered and paid for. Thank you.',
  cancelled: 'Your order has been cancelled. If this is a mistake, please contact us.',
};
