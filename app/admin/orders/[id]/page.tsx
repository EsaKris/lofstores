import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { requireStaff } from '@/lib/auth';
import { STATUS, naira } from '@/lib/config';
export default async function Order(
  props: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string }> }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const me = await requireStaff();
  const { data: o } = await db.from('orders').select('*').eq('id', params.id).maybeSingle();
  if (!o || (me.role === 'rep' && o.rep_id !== me.id)) notFound();
  const [{ data: agents }, { data: reps }, { data: events }] = await Promise.all([
    db.from('agents').select('*').or(`state.eq."${o.state}"${o.agent_id ? `,id.eq.${o.agent_id}` : ''}`).order('name'), db.from('staff').select('id,name').eq('role', 'rep').eq('active', true),
    db.from('order_events').select('*, staff(name)').eq('order_id', o.id).order('id', { ascending: false })]);
  const intl = o.phone.replace(/^\+/, '').replace(/^0/, '234');
  return <>
    <h1>{o.number} · {o.name}</h1>{searchParams.msg && <p className="flash">{searchParams.msg}</p>}
    <div className="card"><p>{o.qty} bottle(s) · <b>{naira(o.amount)}</b> pay on delivery<br />{o.address}, {o.state}<br />{o.phone} {o.alt_phone}</p>
      <div className="filters"><a className="btn" href={`tel:${o.phone}`}>Call</a><a className="btn wa" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${intl}?text=${encodeURIComponent(`Hello ${o.name}, I am calling to confirm your Bio-Oil order ${o.number} (${o.qty} bottle(s), ${naira(o.amount)}, pay on delivery).`)}`}>WhatsApp</a></div></div>
    {o.remittance_id ? <p className="flash">Money received from the agent. This order is locked.</p> :
      <form method="post" action="/api/admin/action" className="card stack"><input type="hidden" name="do" value="update" /><input type="hidden" name="id" value={o.id} />
        <label>Status<select name="status" defaultValue={o.status}>{Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label>Follow up on<input type="date" name="follow_up_on" defaultValue={o.follow_up_on || ''} /></label>
        <label>Delivery agent<select name="agent_id" defaultValue={o.agent_id || (agents?.length === 1 ? agents[0].id : '')}><option value="">Not assigned</option>{agents?.map(a => <option key={a.id} value={a.id}>{a.name} · {a.state}</option>)}</select></label>
        <label>Agent’s delivery fee (₦)<input type="number" name="delivery_fee" min="0" defaultValue={o.delivery_fee} /></label>
        {me.role === 'admin' && <label>Sales rep<select name="rep_id" defaultValue={o.rep_id || ''}><option value="">Unassigned</option>{reps?.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>}
        <textarea name="note" placeholder="What did the customer say?" rows={3} /><button className="btn">Save update</button></form>}
    {me.role === 'admin' && o.status === 'delivered_paid' && !o.remittance_id && <form method="post" action="/api/admin/action" className="card stack">
      <h2>Agent should send {naira(o.amount - o.delivery_fee)}</h2>
      <input type="hidden" name="do" value="remit" /><input type="hidden" name="back" value="1" /><input type="hidden" name="order" value={o.id} /><input type="hidden" name="agent_id" value={o.agent_id} />
      <input type="number" name="amount" min="0" placeholder="Amount that entered your account (₦)" required /><input name="note" placeholder="Bank reference or note" /><button className="btn">Confirm money received</button></form>}
    <div className="card"><h2>History</h2>{events?.map(e => <p key={e.id}><b>{STATUS[e.status]}</b> {e.note}<br /><small>{e.staff?.name} · {new Date(e.created_at).toLocaleString('en-NG', { timeZone: 'Africa/Lagos' })}</small></p>)}</div>
  </>;
}
