import Link from 'next/link';
import { db, allRows } from '@/lib/db';
import { requireStaff } from '@/lib/auth';
import { PACKAGES, STATUS, naira, today } from '@/lib/config';
import { Icon } from '@/components/Nav';
import { Spark, AreaChart, Bars, Donut, short } from '@/components/charts';
const RANGES: Record<string, [string, number]> = { today: ['Today', 1], '7': ['7 days', 7], '30': ['30 days', 30], '90': ['90 days', 90] };
const dk = (t: string | number) => new Date(+new Date(t) + 3600e3).toISOString().slice(0, 10);   // Lagos date
export default async function Dashboard(props: { searchParams: Promise<{ range?: string }> }) {
  const searchParams = await props.searchParams;
  const me = await requireStaff(), admin = me.role === 'admin';
  const key = RANGES[searchParams.range || ''] ? searchParams.range! : '30', N = RANGES[key][1], CN = Math.max(N, 7), now = Date.now();
  const orders = await allRows(() => { const q = db.from('orders').select('*').order('created_at', { ascending: false }).order('id'); return admin ? q : q.eq('rep_id', me.id); });
  // Money is for admins only.
  const remits = admin ? await allRows(() => db.from('remittances').select('id,amount,created_at').order('id')) : [];
  const byDay = (l: any[], at: string, v: (x: any) => number) => { const m: Record<string, number> = {}; l.forEach(x => { if (x[at]) { const k = dk(x[at]); m[k] = (m[k] || 0) + v(x); } }); return m; };
  const paid = orders.filter(o => o.status === 'delivered_paid');
  const money = admin ? byDay(remits, 'created_at', r => r.amount) : byDay(paid, 'delivered_at', o => o.amount), placed = byDay(orders, 'created_at', () => 1), delivered = byDay(paid, 'delivered_at', () => 1), bottles = byDay(paid, 'delivered_at', o => o.qty);
  const keys = (off: number, n = N) => Array.from({ length: n }, (_, i) => dk(now - (n - 1 - i + off * n) * 864e5));
  const sum = (m: Record<string, number>, off = 0) => keys(off).reduce((t, k) => t + (m[k] || 0), 0);
  const days = keys(0, CN), labels = days.map(d => `${+d.slice(8)} ${new Date(d).toLocaleString('en', { month: 'short', timeZone: 'UTC' })}`);
  const kpi = (icon: string, cls: string, label: string, m: Record<string, number>, color: string, fmt: (n: number) => string = String) => {
    const a = sum(m), b = sum(m, 1), up = a > b;
    return <div className="card kpi2"><div className="kh"><span className={`ic ${cls}`}><Icon n={icon} size={20} /></span><span className={`delta ${a === b ? 'flat' : up ? 'up' : 'down'}`}>{b ? `${up ? '+' : ''}${Math.round((a - b) / b * 100)}%` : a ? 'New' : '—'}</span></div><small>{label}</small><b>{fmt(a)}</b><Spark data={days.slice(-14).map(d => m[d] || 0)} color={color} id={cls} /></div>;
  };
  const since = keys(0, CN)[0], recentAll = orders.filter(o => dk(o.created_at) >= since);
  const groups: [string, string, string[]][] = [['To call', '#e8b84a', ['new', 'missed_call', 'follow_up']], ['Confirmed, on the way', '#6b4cff', ['confirmed', 'with_agent']], ['Delivered & paid', '#2fb783', ['delivered_paid']], ['Failed or cancelled', '#9a98a3', ['failed', 'cancelled']]];
  const parts = groups.map(([label, color, s]) => ({ label, color, value: recentAll.filter(o => s.includes(o.status)).length }));
  const n = (f: (o: any) => boolean) => orders.filter(f).length;
  const rem: [string, string, string, number, string][] = [
    ['New orders to call', '/admin/orders?status=new', 'v', n(o => o.status === 'new'), 'bag'],
    ['Follow-ups due', '/admin/orders?status=due', 'o', n(o => o.follow_up_on && o.follow_up_on <= today() && !['delivered_paid', 'failed', 'cancelled'].includes(o.status)), 'heart'],
    ['With delivery agents', '/admin/orders?status=with_agent', 'k', n(o => o.status === 'with_agent'), 'box'],
    ...(admin ? [['Money still with agents', '/admin/money', 'g', paid.filter(o => !o.remittance_id).length, 'wallet'] as [string, string, string, number, string]] : []),
  ];
  const t = today(), [y, m] = t.split('-').map(Number), first = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return <>
    <div className="pagehead welcome"><div><h1>Welcome,<br />{me.name.split(' ')[0]}</h1><p className="sub">{admin ? 'Here is how Bio-Oil is doing.' : 'Here is how your orders are doing.'}</p></div>
      <div className="seg">{Object.entries(RANGES).map(([k, [l]]) => <Link key={k} className={k === key ? 'on' : ''} href={`/admin?range=${k}`}>{l}</Link>)}</div></div>
    <div className="kgrid">{admin ? kpi('wallet', 'v', 'Money received', money, '#6b4cff', naira) : kpi('wallet', 'v', 'My sales', money, '#6b4cff', naira)}{kpi('bag', 'o', 'Orders placed', placed, '#ff8a4c')}{kpi('box', 'g', 'Bottles delivered', bottles, '#e8b84a')}{kpi('heart', 'k', 'Paid deliveries', delivered, '#2fb783')}</div>
    <div className="dgrid"><div>
      <div className="card"><div className="ch"><div><h2>{admin ? 'Money received' : 'My sales'}</h2><small>Last {CN} days</small></div></div><AreaChart id="main" labels={labels} data={days.map(d => money[d] || 0)} fmt={v => '₦' + short(v)} /></div>
      <div className="two">
        <div className="card"><div className="ch"><div><h2>Orders by status</h2><small>Last {CN} days</small></div></div><Donut parts={parts} big={String(recentAll.length)} small="orders" /></div>
        <div className="card"><div className="ch"><div><h2>Orders by package</h2><small>Last {CN} days</small></div></div><div className="prog">{Object.entries(PACKAGES).map(([k, p], i) => { const c = recentAll.filter(o => o.package === k).length; return <div key={k}><div className="t"><span>{p.label}</span><b>{c}</b></div><div className="bar"><i style={{ width: `${c / Math.max(1, recentAll.length) * 100}%`, background: ['#6b4cff', '#ff8a4c', '#2fb783'][i] }} /></div></div>; })}</div></div>
      </div>
      <div className="card"><div className="ch"><div><h2>Bottles delivered per day</h2><small>Last {CN} days</small></div></div><Bars labels={labels} data={days.map(d => bottles[d] || 0)} /></div>
      <div><div className="ch"><h2 style={{ margin: 0 }}>Recent orders</h2><Link href="/admin/orders" className="btn alt" style={{ minHeight: 34 }}>All orders</Link></div>
        <div className="scroll"><table className="rt"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead><tbody>{orders.slice(0, 7).map(o => <tr key={o.id}><td data-label="Order"><Link href={`/admin/orders/${o.id}`}><b>{o.number}</b></Link></td><td data-label="Customer">{o.name}</td><td data-label="Total">{naira(o.amount)}</td><td data-label="Status"><span className="pill info">{STATUS[o.status]}</span></td></tr>)}{!orders.length && <tr><td colSpan={4} className="empty">No orders yet.</td></tr>}</tbody></table></div></div>
    </div>
    <div className="rail">
      <div className="card me2"><div className="av2">{me.name.slice(0, 1).toUpperCase()}</div><b style={{ fontSize: 17 }}>{me.name}</b><br /><small>{admin ? 'Admin' : 'Sales rep'}</small><div className="qa"><Link className="btn" href="/admin/orders">Orders</Link>{admin ? <Link className="btn alt" href="/admin/accounts">Accounts</Link> : <Link className="btn alt" href="/admin/my-sales">My pay</Link>}</div></div>
      <div className="card"><h2>Needs attention</h2><div className="rem">{rem.map(([l, href, c, v, ic]) => <Link key={l} href={href}><span className={`ri ic ${c}`}><Icon n={ic} /></span><span className="rt2"><b style={{ fontWeight: 600 }}>{l}</b></span><span className="n">{v}</span></Link>)}</div></div>
      <div className="card"><div className="ch"><h2 style={{ margin: 0 }}>{new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</h2><small>Dots = paid deliveries</small></div>
        <div className="cal">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="h">{d}</span>)}{Array.from({ length: first }, (_, i) => <span key={'e' + i} />)}{Array.from({ length: dim }, (_, i) => { const d = `${t.slice(0, 8)}${String(i + 1).padStart(2, '0')}`; return <span key={i} className={`${d === t ? 'today' : ''}${delivered[d] ? ' has' : ''}`}>{i + 1}</span>; })}</div></div>
    </div></div>
  </>;
}
