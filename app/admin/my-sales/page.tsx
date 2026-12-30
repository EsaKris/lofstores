import Link from 'next/link';
import { db, allRows } from '@/lib/db';
import { requireStaff } from '@/lib/auth';
import { naira, today } from '@/lib/config';
const day = (t: string) => new Date(+new Date(t) + 3600e3).toISOString().slice(0, 10);   // Lagos date
export default async function MySales(props: { searchParams: Promise<{ month?: string }> }) {
  const q = await props.searchParams, me = await requireStaff();
  const month = /^\d{4}-\d{2}$/.test(q.month || '') ? q.month! : today().slice(0, 7);
  // Every query is filtered by the signed-in person's own id, never by anything from the address bar.
  const [sales, paid, salaries] = await Promise.all([
    allRows(() => db.from('orders').select('id,number,name,qty,amount,commission,remittance_id,delivered_at,remittances(created_at)').eq('rep_id', me.id).eq('status', 'delivered_paid').order('delivered_at', { ascending: false }).order('id')),
    allRows(() => db.from('expenses').select('id,amount,spent_on,pay_month').eq('paid_to', me.id).eq('voided', false).order('spent_on', { ascending: false }).order('id')),
    allRows(() => db.from('salaries').select('from_month,amount').eq('staff_id', me.id).order('from_month', { ascending: false }))]);
  const confirmed = sales.filter((o: any) => o.remittances && day(o.remittances.created_at).startsWith(month)), waiting = sales.filter(o => !o.remittance_id);
  const sum = (l: any[], k: string) => l.reduce((t, x) => t + x[k], 0);
  const salary = salaries.find(s => s.from_month <= month)?.amount || 0, commission = sum(confirmed, 'commission'), got = sum(paid.filter(p => p.pay_month === month), 'amount'), due = salary + commission - got;
  const cards = [['My confirmed sales', naira(sum(confirmed, 'amount'))], ['Deliveries', String(confirmed.length)], ['Salary', naira(salary)], ['Commission', naira(commission)], ['Paid to me', naira(got)], [due < 0 ? 'Paid in advance' : 'Still to be paid', naira(Math.abs(due))]];
  const table = (rows: any[], wait: boolean) => <div className="scroll"><table className="rt"><thead><tr><th>Order</th><th>Customer</th><th>Sale</th><th>Commission</th><th>Delivered</th></tr></thead><tbody>
    {rows.map(o => <tr key={o.id}><td data-label="Order"><Link href={`/admin/orders/${o.id}`}><b>{o.number}</b></Link></td><td data-label="Customer">{o.name}</td><td data-label="Sale">{naira(o.amount)}</td><td data-label="Commission">{wait ? 'Waiting' : naira(o.commission)}</td><td data-label="Delivered">{o.delivered_at ? day(o.delivered_at) : '—'}</td></tr>)}
    {!rows.length && <tr><td colSpan={5} className="empty">Nothing here yet.</td></tr>}</tbody></table></div>;
  return <>
    <div className="pagehead"><div><h1>My sales &amp; pay</h1><p className="sub">Only your own records.</p></div>
      <form className="filters"><input type="month" name="month" defaultValue={month} /><button className="btn">Show month</button></form></div>
    <div className="kgrid">{cards.map(([l, v]) => <div className="card kpi2" key={l}><small>{l}</small><b>{v}</b></div>)}</div>
    <h2>Confirmed sales</h2>{table(confirmed, false)}
    <h2>Delivered, waiting for money to be confirmed</h2>{table(waiting, true)}
    <div className="card"><h2>Payments to me</h2>{paid.map(p => <p key={p.id}>{p.spent_on} · <b>{naira(p.amount)}</b> <small>for {p.pay_month}</small></p>)}{!paid.length && <p className="muted">No payments recorded yet.</p>}</div>
  </>;
}
