import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { requireStaff } from '@/lib/auth';
export default async function Campaign(props: { searchParams: Promise<{ msg?: string }> }) {
  const searchParams = await props.searchParams;
  if ((await requireStaff()).role !== 'admin') redirect('/admin');
  const { data: c } = await db.from('campaign').select('*').single();
  return <><h1>Sales page</h1>{searchParams.msg && <p className="flash">{searchParams.msg}</p>}
    <form method="post" action="/api/admin/action" className="card stack"><input type="hidden" name="do" value="campaign" />
      <p>Countdown ends: <b>{c?.ends_at ? new Date(c.ends_at).toLocaleString('en-NG', { timeZone: 'Africa/Lagos' }) : 'not set (hidden)'}</b></p>
      <label><input type="checkbox" name="start" /> Start a new 24-hour countdown from now</label>
      <label><input type="checkbox" name="clear" /> Remove the countdown</label>
      <label><input type="checkbox" name="notifications" defaultChecked={c?.notifications} /> Show recent-order pop-ups (real confirmed orders only)</label>
      <button className="btn">Save</button></form></>;
}
