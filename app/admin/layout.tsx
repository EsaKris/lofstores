import { requireStaff } from '@/lib/auth';
import { db } from '@/lib/db';
import { today } from '@/lib/config';
import Nav, { type NavGroup } from '@/components/Nav';
import Topbar from '@/components/Topbar';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Bio-Oil Admin', robots: { index: false, follow: false } };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const me = await requireStaff(), admin = me.role === 'admin';
  let q = db.from('orders').select('id', { count: 'exact', head: true }).lte('follow_up_on', today()).not('status', 'in', '(delivered_paid,failed,cancelled)');
  if (!admin) q = q.eq('rep_id', me.id);
  const due = (await q).count || 0;
  const groups: NavGroup[] = [
    { label: 'Overview', items: [{ href: '/admin', label: 'Dashboard', icon: 'grid' }] },
    { label: 'Sell', items: [{ href: '/admin/orders', label: 'Orders', icon: 'bag', badge: due }, ...(admin ? [{ href: '/admin/campaign', label: 'Sales page', icon: 'mega' }] : [])] },
    ...(admin ? [{ label: 'Business', items: [{ href: '/admin/money', label: 'Agent money', icon: 'wallet' }, { href: '/admin/accounts', label: 'Accounts', icon: 'chart' }] }, { label: 'Team', items: [{ href: '/admin/settings', label: 'Settings', icon: 'grid' }, { href: '/admin/team', label: 'Admins & reps', icon: 'shield' }] }] : []),
    { label: 'Me', items: [{ href: '/admin/my-sales', label: 'My sales & pay', icon: 'chart' }, { href: '/admin/bank', label: 'My bank details', icon: 'users' }] },
  ];
  const date = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Lagos' });
  return <div className="app"><Nav groups={groups} name={me.name} role={me.role} /><div className="col"><Topbar name={me.name} role={me.role} unread={due} date={date} /><main className="pg">{children}</main></div></div>;
}
