import { db } from '@/lib/db';
import { requireStaff } from '@/lib/auth';
export default async function Bank(props: { searchParams: Promise<{ msg?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireStaff();
  const { data } = await db.from('staff').select('bank_name,account_number,account_name').eq('id', me.id).single();
  return <>
    <h1>My bank details</h1>{searchParams.msg && <p className="flash">{searchParams.msg}</p>}
    <form method="post" action="/api/admin/action" className="card stack"><input type="hidden" name="do" value="bank" />
      <label>Bank name<input name="bank_name" defaultValue={data?.bank_name || ''} required /></label>
      <label>Account number<input name="account_number" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} defaultValue={data?.account_number || ''} required /></label>
      <label>Account name<input name="account_name" defaultValue={data?.account_name || ''} required /></label>
      <p className="muted">Your salary and commission will be sent here. Only you and the admins can see it.</p>
      <button className="btn">Save</button></form>
  </>;
}
