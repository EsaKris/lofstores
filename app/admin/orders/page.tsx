import Link from 'next/link';
import { getSettings } from '@/lib/settings';
import { db, allRows } from '@/lib/db';
import { requireStaff } from '@/lib/auth';
import { STATUS, STATES, naira, today } from '@/lib/config';
export default async function Orders(
  props: { searchParams: Promise<{ status?: string; q?: string; msg?: string }> }
) {
  const q = await props.searchParams;
  const me = await requireStaff(), PACKAGES = (await getSettings()).packages;
  const all = await allRows(() => {
    const query = db.from('orders').select('*, staff(name)').order('created_at', { ascending: false }).order('id');
    return me.role === 'rep' ? query.eq('rep_id', me.id) : query;
  });
  const due = (o: any) => o.follow_up_on && o.follow_up_on <= today() && !['delivered_paid', 'failed', 'cancelled'].includes(o.status);
  const term = (q.q || '').toLowerCase();
  const rows = all.filter(o => (!q.status || (q.status === 'due' ? due(o) : o.status === q.status)) && (!term || `${o.number} ${o.name} ${o.phone}`.toLowerCase().includes(term))).slice(0, 200);
  return <>
    <h1>Orders</h1>{q.msg && <p className="flash">{q.msg}</p>}
    <div className="chips">{[['', 'All'], ['due', 'Due today'], ...Object.entries(STATUS)].map(([k, l]) => <Link key={k} className={`chip${(q.status || '') === k ? ' on' : ''}`} href={k ? `/admin/orders?status=${k}` : '/admin/orders'}>{l}</Link>)}</div>
    <form className="filters"><input name="q" placeholder="Name, phone or order number" defaultValue={q.q} /><button className="btn">Search</button></form>
    <div className="scroll"><table className="rt"><thead><tr><th>Order</th><th>Customer</th><th>Package</th><th>Status</th><th>Rep</th></tr></thead><tbody>
      {rows.map(o => <tr key={o.id}><td data-label="Order"><Link href={`/admin/orders/${o.id}`}><b>{o.number}</b></Link></td><td data-label="Customer">{o.name}<br /><small>{o.phone} · {o.state}</small></td><td data-label="Package">{o.qty} bottle(s) · {naira(o.amount)}</td><td data-label="Status"><span className="pill info">{STATUS[o.status]}</span>{due(o) && <span className="pill warn">Due</span>}</td><td data-label="Rep">{o.staff?.name || '—'}</td></tr>)}
      {!rows.length && <tr><td colSpan={5} className="empty">No orders here yet.</td></tr>}</tbody></table></div>
    <details className="card"><summary>Add a phone or WhatsApp order</summary>
      <form method="post" action="/api/admin/action" className="stack mt"><input type="hidden" name="do" value="new" />
        <input name="name" placeholder="Full name" required /><input name="phone" placeholder="Phone" required /><select name="state" required defaultValue=""><option value="" disabled>Choose state</option>{STATES.map(s => <option key={s}>{s}</option>)}</select><input name="address" placeholder="Delivery address" required />
        <select name="package">{Object.entries(PACKAGES).map(([k, p]) => <option key={k} value={k}>{p.label} · {naira(p.price)}</option>)}</select><button className="btn">Save order</button></form></details>
  </>;
}
