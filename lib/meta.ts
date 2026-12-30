import { createHash } from 'crypto';
import { getSettings } from './settings';
import { db } from './db';
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
// Tells Meta a sale happened, once the money is confirmed.
export async function sendPurchase(ids: string[]) {
  const pixel = (await getSettings()).pixel, token = process.env.META_CAPI_TOKEN;
  if (!pixel || !token) return;
  const { data } = await db.from('orders').select('number,phone,amount,meta').in('id', ids);
  if (!data?.length) return;
  const events = data.map(o => ({ event_name: 'Purchase', event_time: Math.floor(Date.now() / 1000), event_id: `${o.number}-paid`, action_source: 'system_generated',
    user_data: { ph: [hash(o.phone.replace(/^\+/, '').replace(/^0/, '234'))], ...(o.meta?.fbp ? { fbp: o.meta.fbp } : {}), ...(o.meta?.fbc ? { fbc: o.meta.fbc } : {}) },
    custom_data: { currency: 'NGN', value: o.amount } }));
  const r = await fetch(`https://graph.facebook.com/${process.env.META_API_VERSION || 'v26.0'}/${pixel}/events`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: events, access_token: token }), signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!r?.ok) console.error('Meta purchase not sent', r?.status);
}
