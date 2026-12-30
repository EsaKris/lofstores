import { redirect } from 'next/navigation';
import { db, allRows } from '@/lib/db';
import { requireStaff } from '@/lib/auth';
import { naira, today } from '@/lib/config';
const TYPES: Record<string, string> = { stock: 'Buying stock', adverts: 'Adverts', staff_pay: 'Staff pay', other: 'Other' };
const day = (t: string) => new Date(+new Date(t) + 3600e3).toISOString().slice(0, 10);   // Lagos date
export default async function Accounts(props: { searchParams: Promise<{ month?: string; msg?: string }> }) {
  const q = await props.searchParams;
  if ((await requireStaff()).role !== 'admin') redirect('/admin');
  const month = q.month ?? today().slice(0, 7);   // empty = all time
  const [remits, spent, staff, salaries] = await Promise.all([
    allRows(() => db.from('remittances').select('id, amount, created_at, orders(qty, delivery_fee, rep_id, commission)').order('id')),
    allRows(() => db.from('expenses').select('*').eq('voided', false).order('spent_on', { ascending: false }).order('id')),
    allRows(() => db.from('staff').select('id,name,role,active,bank_name,account_number,account_name,bank_updated_at').order('name').order('id')),
    allRows(() => db.from('salaries').select('*').order('from_month', { ascending: false }).order('staff_id'))]);
  const inMonth = remits.filter(r => day(r.created_at).startsWith(month));
  const exp = spent.filter(e => e.spent_on.startsWith(month));
  const orders = inMonth.flatMap(r => r.orders);
  const total = (l: any[], k: string) => l.reduce((t, x) => t + x[k], 0);
  const received = total(inMonth, 'amount'), fees = total(orders, 'delivery_fee'), costs = total(exp, 'amount');
  const cards = [['Money received', naira(received)], ['Deliveries paid', String(orders.length)], ['Bottles delivered', String(total(orders, 'qty'))], ['Agents’ delivery fees', naira(fees)], ...Object.entries(TYPES).map(([k, l]) => [l, naira(total(exp.filter(e => e.category === k), 'amount'))]), [received >= costs ? 'Profit' : 'Loss', naira(Math.abs(received - costs))]];
  const pay = staff.map(s => {
    const mine = orders.filter(o => o.rep_id === s.id), commission = total(mine, 'commission');
    const salary = month ? salaries.find(x => x.staff_id === s.id && x.from_month <= month)?.amount || 0 : 0;
    const paid = total(spent.filter(e => e.paid_to === s.id && (e.pay_month || '').startsWith(month)), 'amount');
    return { ...s, count: mine.length, commission, salary, paid, due: salary + commission - paid };
  });
  const owed = pay.reduce((t, p) => t + Math.max(0, p.due), 0);
  if (month) cards.push(['Still owed to staff', naira(owed)], ['Profit after staff are paid', (received - costs - owed < 0 ? '−' : '') + naira(Math.abs(received - costs - owed))]);
  const name = (id: string) => staff.find(s => s.id === id)?.name;
  return <>
    <h1>Accounts</h1>{q.msg && <p className="flash">{q.msg}</p>}
    <form className="filters"><input type="month" name="month" defaultValue={month} /><button className="btn">Show month</button><a className="btn alt" href="/admin/accounts?month=">All time</a></form>
    <div className="kgrid">{cards.map(([l, v]) => <div className="card kpi2" key={l}><small>{l}</small><b>{v}</b></div>)}</div>
    <p className="muted">Profit = money received minus everything recorded as spent. Delivery fees are already taken out before the money reaches you.</p>
    <div className="card"><h2>Staff pay {month ? `for ${month}` : '(all time)'}</h2>
      {!month && <p className="muted">Pick a month to see salaries and balances.</p>}
      <div className="scroll"><table className="rt"><thead><tr><th>Name</th><th>Paid deliveries</th><th>Salary</th><th>Commission</th><th>Already paid</th><th>Balance</th><th>Send to</th></tr></thead><tbody>
        {pay.map(p => <tr key={p.id}><td data-label="Name">{p.name}</td><td data-label="Paid deliveries">{p.count}</td><td data-label="Salary">{month ? naira(p.salary) : '—'}</td><td data-label="Commission">{naira(p.commission)}</td><td data-label="Already paid">{naira(p.paid)}</td>
          <td data-label="Balance">{!month ? '—' : p.due > 0 ? <b>Owe {naira(p.due)}</b> : p.due < 0 ? `Overpaid ${naira(-p.due)}` : 'Settled'}</td>
          <td data-label="Send to">{p.account_number ? <>{p.bank_name} <b>{p.account_number}</b><br /><small>{p.account_name} · changed {day(p.bank_updated_at)}</small></> : <span className="muted">Not filled yet</span>}</td></tr>)}</tbody></table></div></div>
    <form method="post" action="/api/admin/action" className="card stack"><h2>Record money you spent</h2><input type="hidden" name="do" value="expense" />
      <select name="category">{Object.entries(TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      <input type="number" name="amount" min="1" step="1" placeholder="Amount (₦)" required /><input type="date" name="spent_on" defaultValue={today()} required />
      <select name="paid_to" defaultValue=""><option value="">Staff paid (for staff pay only)</option>{staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      <label>Pay is for month (staff pay only)<input type="month" name="pay_month" defaultValue={month || today().slice(0, 7)} /></label><input name="note" placeholder="Note" /><button className="btn">Save</button></form>
    <div className="card"><h2>Spending</h2>{exp.map(e => <form key={e.id} method="post" action="/api/admin/action" className="filters"><input type="hidden" name="do" value="void" /><input type="hidden" name="id" value={e.id} />
      <span>{e.spent_on} · {TYPES[e.category]}{e.paid_to ? ` to ${name(e.paid_to)}` : ''} · <b>{naira(e.amount)}</b> <small>{e.note}</small></span><button className="btn alt">Remove</button></form>)}</div>
  </>;
}
