import Link from 'next/link';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { requireStaff } from '@/lib/auth';
import { naira, STATES } from '@/lib/config';
export default async function Money(props: { searchParams: Promise<{ msg?: string; state?: string }> }) {
  const q = await props.searchParams;
  if ((await requireStaff()).role !== 'admin') redirect('/admin');
  const [{ data: agents }, { data: open }, { data: past }] = await Promise.all([
    db.from('agents').select('*').order('state').order('name'),
    db.from('orders').select('id,number,name,state,amount,delivery_fee,agent_id').eq('status', 'delivered_paid').is('remittance_id', null).order('delivered_at'),
    db.from('remittances').select('*, agents(name,state), orders(number)').order('created_at', { ascending: false }).limit(100)]);
  const rows: any[] = (open || []).filter(o => !q.state || o.state === q.state);
  const agent = (id: string) => agents?.find(a => a.id === id);
  return <>
    <h1>Agent money</h1>{q.msg && <p className="flash">{q.msg}</p>}
    <form className="filters"><select name="state" defaultValue={q.state || ''}><option value="">All states</option>{STATES.map(s => <option key={s}>{s}</option>)}</select><button className="btn">Show</button></form>
    <h2>Waiting for {naira(rows.reduce((t, o) => t + o.amount - o.delivery_fee, 0))} from {rows.length} delivery(ies)</h2>
    {rows.map(o => <form key={o.id} method="post" action="/api/admin/action" className="card stack">
      <input type="hidden" name="do" value="remit" /><input type="hidden" name="order" value={o.id} /><input type="hidden" name="agent_id" value={o.agent_id} />
      <p><Link href={`/admin/orders/${o.id}`}><b>{o.number}</b></Link> {o.name}, {o.state}<br />{agent(o.agent_id)?.name} {agent(o.agent_id)?.phone} should send <b>{naira(o.amount - o.delivery_fee)}</b> <small>({naira(o.amount)} − fee {naira(o.delivery_fee)})</small></p>
      <input type="number" name="amount" min="0" placeholder="Amount that entered your account (₦)" required /><input name="note" placeholder="Bank reference or note" /><button className="btn">Confirm money received</button></form>)}
    <div className="card"><h2>Received</h2>{past?.map((r: any) => <p key={r.id}>{r.orders?.map((o: any) => o.number).join(', ')} · {r.agents?.name}, {r.agents?.state}: <b>{naira(r.amount)}</b> of {naira(r.expected)} {r.amount !== r.expected && <span className="pill bad">{r.amount < r.expected ? 'Short' : 'Over'} {naira(Math.abs(r.expected - r.amount))}</span>}<br /><small>{r.created_at.slice(0, 10)} {r.note}</small></p>)}</div>
    <form method="post" action="/api/admin/action" className="card stack"><h2>Add delivery agent</h2><input type="hidden" name="do" value="agent" /><input name="name" placeholder="Name" required /><input name="phone" placeholder="Phone" />
      <select name="state" required defaultValue=""><option value="" disabled>Choose state</option>{STATES.map(s => <option key={s}>{s}</option>)}</select><button className="btn">Add agent</button></form>
    <div className="card"><h2>Agents ({agents?.length || 0})</h2>{agents?.map(a => <p key={a.id}>{a.state}: <b>{a.name}</b> {a.phone}</p>)}
      <small>States without an agent: {STATES.filter(s => !agents?.some(a => a.state === s)).join(', ') || 'none'}</small></div>
  </>;
}
