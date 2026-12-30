import { NextResponse } from 'next/server';
import { after } from 'next/server';
import { revalidatePath } from 'next/cache';
import { sendPurchase } from '@/lib/meta';
import { backup } from '@/lib/backup';
import { sendEmail, ORDER_EMAIL } from '@/lib/email';
import { db } from '@/lib/db';
import { getStaff } from '@/lib/auth';
import { createOrder } from '@/lib/orders';
import { STATUS, STATES, today } from '@/lib/config';
export async function POST(req: Request) {
  const me = await getStaff();
  if (!me) return new NextResponse('Unauthorised', { status: 401 });
  const f = await req.formData(), act = String(f.get('do')), s = (k: string) => String(f.get(k) || '').trim().slice(0, 500);
  const go = (path: string, msg: string) => NextResponse.redirect(new URL(`${path}?msg=${encodeURIComponent(msg)}`, req.url), 303);

  if (act === 'new') { const r = await createOrder(Object.fromEntries(f)); return go('/admin/orders', r.error || `Order ${r.number} saved`); }

  if (act === 'update') {
    const id = s('id'), page = `/admin/orders/${id}`, status = s('status');
    const { data: o } = await db.from('orders').select('*').eq('id', id).maybeSingle();
    if (!o || (me.role === 'rep' && o.rep_id !== me.id)) return go('/admin/orders', 'Order not found');
    if (o.remittance_id) return go(page, 'Money already received for this order, so it is locked');
    if (!STATUS[status]) return go(page, 'Choose a status');
    const agent = s('agent_id') || null, fee = Math.max(0, parseInt(s('delivery_fee'), 10) || 0);
    if (['with_agent', 'delivered_paid'].includes(status) && !agent) return go(page, 'Choose the delivery agent first');
    if (fee > o.amount) return go(page, 'Delivery fee is higher than the order amount');
    const { error } = await db.from('orders').update({ status, agent_id: agent, delivery_fee: fee, follow_up_on: s('follow_up_on') || null,
      delivered_at: status === 'delivered_paid' ? o.delivered_at || new Date().toISOString() : null,
      ...(me.role === 'admin' && s('rep_id') ? { rep_id: s('rep_id') } : {}) }).eq('id', id).is('remittance_id', null);
    if (error) return go(page, 'Could not save');
    await db.from('order_events').insert({ order_id: id, staff_id: me.id, status, note: s('note') || null });
    if (status !== o.status && ORDER_EMAIL[status]) after(() => sendEmail(o.email, `Bio-Oil order ${o.number}`, [`Hello ${o.name},`, ORDER_EMAIL[status], `Order ${o.number}: ${o.qty} bottle(s), pay on delivery.`]));
    after(async () => {
      const { data: ag } = agent ? await db.from('agents').select('name').eq('id', agent).maybeSingle() : { data: null };
      await backup('Updates', { number: o.number, customer: o.name, phone: o.phone, status: STATUS[status], note: s('note'), agent: ag?.name, delivery_fee: fee, follow_up_on: s('follow_up_on'), by: me.name });
    });
    return go(page, 'Saved');
  }

  if (act === 'bank') {   // everyone can change only their own details
    const bank_name = s('bank_name'), account_number = s('account_number'), account_name = s('account_name');
    if (!bank_name || !account_name || !/^\d{10}$/.test(account_number)) return go('/admin/bank', 'Enter the bank, the 10-digit account number and the account name');
    const { error } = await db.from('staff').update({ bank_name, account_number, account_name, bank_updated_at: new Date().toISOString() }).eq('id', me.id);
    return go('/admin/bank', error ? 'Could not save' : 'Bank details saved');
  }

  if (me.role !== 'admin') return new NextResponse('Admin only', { status: 403 });
  await db.from('audit_log').insert({ staff_id: me.id, action: act, details: Object.fromEntries([...f.entries()].filter(([k]) => k !== 'password' && k !== 'do')) });
  if (act === 'settings') {
    const packages: Record<string, { price: number; was: number }> = {};
    for (const k of ['single', 'starter', 'popular']) {
      const price = Number(s(`price_${k}`)), was = Number(s(`was_${k}`));
      if (!Number.isInteger(price) || !Number.isInteger(was) || price <= 0 || was < price) return go('/admin/settings', 'Use whole naira amounts. The old price cannot be lower than the selling price.');
      packages[k] = { price, was };
    }
    const whatsapp = s('whatsapp').replace(/[\s-]/g, ''), pixel = s('pixel'), ga = s('ga').toUpperCase();
    if (ga && !/^G-[A-Z0-9]+$/.test(ga)) return go('/admin/settings', 'The Google Analytics ID starts with G-');
    if ((whatsapp && !/^(\+?234|0)\d{10}$/.test(whatsapp)) || (pixel && !/^\d{5,20}$/.test(pixel))) return go('/admin/settings', 'Check the WhatsApp number and Pixel ID');
    const { error } = await db.from('settings').update({ data: { packages, banner: s('banner'), headline: s('headline'), intro: s('intro'), whatsapp, pixel, ga } }).eq('id', 1);
    revalidatePath('/'); revalidatePath('/demo');
    return go('/admin/settings', error ? 'Could not save' : 'Saved');
  }
  if (act === 'agent') {
    if (!s('name') || !STATES.includes(s('state'))) return go('/admin/money', 'Enter a name and choose a state');
    const { error } = await db.from('agents').insert({ name: s('name'), phone: s('phone'), state: s('state') });
    if (!error) after(() => backup('Agents', { name: s('name'), phone: s('phone'), state: s('state'), by: me.name }));
    return go('/admin/money', error ? 'Could not add agent' : 'Agent added');
  }
  if (act === 'remit') {
    const ids = f.getAll('order').map(String), amount = parseInt(s('amount'), 10);
    if (!ids.length || !(amount >= 0)) return go('/admin/money', 'Tick the orders and enter the amount received');
    const { error } = await db.rpc('record_remittance', { p_agent: s('agent_id'), p_orders: ids, p_amount: amount, p_note: s('note'), p_staff: me.id });
    if (!error) after(async () => {
      await sendPurchase(ids);
      const { data } = await db.from('orders').select('number,amount,delivery_fee,agents(name)').in('id', ids);
      await backup('Money', { number: data?.map(o => o.number).join(', '), agent: (data?.[0] as any)?.agents?.name, expected: data?.reduce((t, o) => t + o.amount - o.delivery_fee, 0), received: amount, note: s('note'), by: me.name });
    });
    return go(s('back') ? `/admin/orders/${ids[0]}` : '/admin/money', error ? error.message : 'Money recorded');
  }
  if (act === 'campaign') {
    const end = f.get('clear') ? { ends_at: null } : f.get('start') ? { ends_at: new Date(Date.now() + 864e5).toISOString() } : {};
    const { error } = await db.from('campaign').update({ ...end, notifications: !!f.get('notifications') }).eq('id', 1);
    revalidatePath('/'); revalidatePath('/demo');
    return go('/admin/campaign', error ? 'Could not save' : 'Saved');
  }
  const acc = (m: string) => go('/admin/accounts', m);
  if (act === 'expense') {
    const category = s('category'), amount = Number(s('amount')), paid_to = category === 'staff_pay' ? s('paid_to') || null : null;
    if (!['stock', 'adverts', 'staff_pay', 'other'].includes(category) || !Number.isInteger(amount) || amount <= 0 || !s('spent_on')) return acc('Enter the type, a whole naira amount and the date');
    const pay_month = category === 'staff_pay' ? s('pay_month') || null : null;
    if (category === 'staff_pay' && (!paid_to || !pay_month)) return acc('Choose who was paid and which month it is for');
    const { error } = await db.from('expenses').insert({ category, amount, paid_to, pay_month, note: s('note') || null, spent_on: s('spent_on'), staff_id: me.id });
    if (!error && category !== 'staff_pay') after(() => backup('Expenses', { action: 'added', category, amount, spent_on: s('spent_on'), note: s('note'), by: me.name }));
    return acc(error ? 'Could not save' : 'Saved');
  }
  if (act === 'void') {
    const { error } = await db.from('expenses').update({ voided: true }).eq('id', s('id'));
    if (!error) after(async () => {
      const { data: x } = await db.from('expenses').select('category,amount,spent_on,note').eq('id', s('id')).maybeSingle();
      if (x && x.category !== 'staff_pay') await backup('Expenses', { action: 'removed', ...x, by: me.name });
    });
    return acc(error ? 'Could not remove' : 'Removed');
  }
  const team = (m: string) => go('/admin/team', m);
  const pw = String(f.get('password') || '');
  if (act === 'staff_add') {
    const role = s('role'), email = s('email').toLowerCase();
    if (!s('name') || !['admin', 'rep'].includes(role) || pw.length < 10) return team('Enter a name, email, role and a password of at least 10 characters');
    const { data, error } = await db.auth.admin.createUser({ email, password: pw, email_confirm: true });
    if (error || !data.user) return team('Could not create the login: ' + (error?.message || ''));
    const { error: e2 } = await db.from('staff').insert({ id: data.user.id, name: s('name'), role });
    if (e2) { await db.auth.admin.deleteUser(data.user.id); return team('Could not add this person'); }
    after(() => sendEmail(email, 'Your Bio-Oil staff account', [`Hello ${s('name')},`, `You have been added as ${role === 'admin' ? 'an admin' : 'a sales representative'}.`, `Sign in at ${process.env.SITE_URL || ''}/login with this email address.`, 'Your admin will give you your temporary password separately.']));
    return team(`${s('name')} added`);
  }
  if (act === 'staff_password') {
    if (pw.length < 10) return team('Password needs at least 10 characters');
    const { error } = await db.auth.admin.updateUserById(s('id'), { password: pw });
    return team(error ? 'Could not change password' : 'Password changed');
  }
  if (act === 'staff_pay_settings') {
    const salary = Number(s('salary')), flat = Number(s('flat')), percent = Number(s('percent')), from_month = s('from_month');
    if (![salary, flat].every(n => Number.isInteger(n) && n >= 0) || !(percent >= 0 && percent <= 100) || !/^\d{4}-\d{2}$/.test(from_month)) return team('Check the salary, commission and month');
    const a1 = await db.from('staff').update({ commission_flat: flat, commission_percent: percent }).eq('id', s('id'));
    const a2 = await db.from('salaries').upsert({ staff_id: s('id'), from_month, amount: salary });
    return team(a1.error || a2.error ? 'Could not save pay' : 'Pay saved');
  }
  if (act === 'staff_toggle') {
    const id = s('id');
    if (id === me.id) return team('You cannot deactivate yourself');
    const { data: t } = await db.from('staff').select('active').eq('id', id).maybeSingle();
    if (!t) return team('Person not found');
    const { error } = await db.auth.admin.updateUserById(id, { ban_duration: t.active ? '876000h' : 'none' });
    if (error) return team('Could not update the login');
    await db.from('staff').update({ active: !t.active }).eq('id', id);
    if (t.active) {   // salary stops from next month
      const [y, m] = today().split('-').map(Number), next = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7);
      await db.from('salaries').delete().eq('staff_id', id).gt('from_month', next);
      await db.from('salaries').upsert({ staff_id: id, from_month: next, amount: 0 });
    }
    if (t.active) {   // share their unfinished orders among the remaining reps
      const [{ data: reps }, { data: open }] = await Promise.all([
        db.from('staff').select('id').eq('role', 'rep').eq('active', true),
        db.from('orders').select('id').eq('rep_id', id).not('status', 'in', '(delivered_paid,failed,cancelled)')]);
      for (const [i, o] of (open || []).entries()) await db.from('orders').update({ rep_id: reps?.length ? reps[i % reps.length].id : null }).eq('id', o.id);
    }
    return team(t.active ? 'Deactivated' : 'Reactivated');
  }
  return go('/admin/orders', 'Unknown action');
}
