import { after } from 'next/server';
import { backup } from './backup';
import { sendEmail } from './email';
import { db } from './db';
import { STATES, type PackageKey } from './config';
import { getSettings } from './settings';
const clean = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n);
// Price always comes from PACKAGES, never from the browser.
export async function createOrder(b: any) {
  const PACKAGES = (await getSettings()).packages;
  const p = Object.hasOwn(PACKAGES, b.package) ? PACKAGES[b.package as PackageKey] : null;
  const name = clean(b.name, 120), phone = clean(b.phone, 20).replace(/[^\d+]/g, ''), state = clean(b.state, 40), address = clean(b.address, 300);
  if (!p || name.length < 3 || !/^(\+?234|0)\d{10}$/.test(phone) || !STATES.includes(state) || address.length < 6) return { error: 'Please check your name, phone number, state, address and package.' };
  if (b.website) return { error: 'Your order could not be sent.' };   // hidden field that only bots fill in
  if (b.price && Number(b.price) !== p.price) return { error: 'The price has just changed. Please refresh the page and order again.' };
  const wait = () => AbortSignal.timeout(6000);
  const day = new Date(Date.now() - 864e5).toISOString();
  const { data: recent } = await db.from('orders').select('number,package,created_at').eq('phone', phone).gte('created_at', day).abortSignal(wait());
  const dup = recent?.find(o => o.package === b.package && Date.now() - +new Date(o.created_at) < 600e3);
  if (dup) return { number: dup.number as string };
  if ((recent?.length || 0) >= 5) return { error: 'This number has placed several orders today. Please wait for our call.' };
  const row = { name, phone, state, address, alt_phone: clean(b.alt_phone, 20) || null, email: clean(b.email, 160) || null, package: b.package, qty: p.qty, amount: p.price };
  const { data, error } = await db.from('orders').insert({ ...row, meta: b.meta || null }).select('number').abortSignal(wait()).single();
  if (!error) { after(() => backup('Orders', { ...row, number: data.number, saved_in_crm: 'yes' }));
    after(() => sendEmail(row.email, `We received your order ${data.number}`, [`Hello ${name},`, `We received your order for ${p.qty} bottle(s) of Bio-Oil 200ml. You pay ₦${p.price.toLocaleString('en-NG')} on delivery.`, 'Our representative will call you to confirm it.'])); return { number: data.number as string }; }
  // Database unreachable: the sheet becomes the record. Only report success if it really saved.
  const number = 'BK-' + Date.now().toString(36).toUpperCase();
  return (await backup('Orders', { ...row, number, saved_in_crm: 'NO - add to CRM' })) ? { number } : { error: 'We could not save your order. Please try again.' };
}
