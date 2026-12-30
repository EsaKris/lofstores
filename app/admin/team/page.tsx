import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { requireStaff } from '@/lib/auth';
import { naira, today } from '@/lib/config';
export default async function Team(props: { searchParams: Promise<{ msg?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireStaff();
  if (me.role !== 'admin') redirect('/admin');
  const { data } = await db.from('staff').select('*').order('active', { ascending: false }).order('name');
  const { data: sal } = await db.from('salaries').select('*').order('from_month', { ascending: false });
  const { data: log } = await db.from('audit_log').select('*, staff(name)').order('id', { ascending: false }).limit(30);
  return <>
    <h1>Team</h1>{searchParams.msg && <p className="flash">{searchParams.msg}</p>}
    <form method="post" action="/api/admin/action" className="card stack"><h2>Add admin or sales rep</h2><input type="hidden" name="do" value="staff_add" />
      <input name="name" placeholder="Full name" required /><input name="email" type="email" placeholder="Email" required />
      <input name="password" type="password" minLength={10} placeholder="Temporary password (10+ characters)" autoComplete="new-password" required />
      <select name="role" defaultValue="rep"><option value="rep">Sales rep</option><option value="admin">Admin (sees money and team)</option></select><button className="btn">Add person</button></form>
    {data?.map(p => <div key={p.id} className="card"><p><b>{p.name}</b> · {p.role === 'admin' ? 'Admin' : 'Sales rep'} {!p.active && <span className="pill bad">Deactivated</span>}</p>
      <form method="post" action="/api/admin/action" className="stack"><input type="hidden" name="do" value="staff_pay_settings" /><input type="hidden" name="id" value={p.id} />
        <label>Monthly salary (₦)<input type="number" name="salary" min="0" defaultValue={sal?.find(x => x.staff_id === p.id)?.amount || 0} /></label>
        <label>Salary applies from<input type="month" name="from_month" defaultValue={today().slice(0, 7)} required /></label>
        <label>Commission per paid delivery (₦)<input type="number" name="flat" min="0" defaultValue={p.commission_flat} /></label>
        <label>Commission percent of sale (%)<input type="number" name="percent" min="0" max="100" step="0.01" defaultValue={p.commission_percent} /></label>
        <small className="muted">Example: ₦1,000 per delivery, or 5% of the sale. Leave the one you don’t use at 0. Both are added if both are filled.</small>
        <button className="btn">Save pay</button>
        {sal?.filter(x => x.staff_id === p.id).map(x => <small key={x.from_month}>From {x.from_month}: {naira(x.amount)}</small>)}</form>
      <form method="post" action="/api/admin/action" className="filters"><input type="hidden" name="do" value="staff_password" /><input type="hidden" name="id" value={p.id} /><input name="password" type="password" minLength={10} placeholder="New password" autoComplete="new-password" required /><button className="btn alt">Change password</button></form>
      {p.id !== me.id && <form method="post" action="/api/admin/action"><input type="hidden" name="do" value="staff_toggle" /><input type="hidden" name="id" value={p.id} /><button className="btn alt">{p.active ? 'Deactivate' : 'Reactivate'}</button></form>}</div>)}
    <div className="card"><h2>Recent admin actions</h2>{log?.map((l: any) => <p key={l.id}><b>{l.staff?.name}</b> · {l.action.replace('_', ' ')} <small>{new Date(l.created_at).toLocaleString('en-NG', { timeZone: 'Africa/Lagos' })}</small></p>)}</div>
  </>;
}
