'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Icon } from './Nav';

const TITLES: [string, string][] = [['/admin/orders', 'Orders'], ['/admin/money', 'Agent money'], ['/admin/accounts', 'Accounts'], ['/admin/campaign', 'Sales page'], ['/admin/settings', 'Settings'], ['/admin/team', 'Team'], ['/admin/my-sales', 'My sales & pay'], ['/admin/bank', 'My bank details'], ['/admin', 'Dashboard']];
export default function Topbar({ name, role, unread, date }: { name: string; role: string; unread: number; date: string }) {
  const path = usePathname() || '';
  const title = (TITLES.find(([p]) => path.startsWith(p)) || ['', 'Admin'])[1];
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.dataset.theme === 'dark'), []);
  const flip = () => { const n = !dark; setDark(n); document.documentElement.dataset.theme = n ? 'dark' : 'light'; try { localStorage.setItem('bo_theme', n ? 'dark' : 'light'); } catch {} };
  return (
    <header className="topnav">
      <div className="tn-title"><b>{title}</b><small>{date}</small></div>
      <form className="tn-search" action="/admin/orders" role="search">
        <Icon n="search" size={18} /><input name="q" placeholder="Search name, phone or order number…" aria-label="Search" autoComplete="off" />
      </form>
      <div className="tn-right">
        <Link href="/admin/orders" className="btn tn-cta">View orders</Link>
        <Link href="/admin/orders?status=due" className="tn-ic" aria-label="Follow-ups due"><Icon n="bell" size={20} />{unread > 0 && <em>{unread > 99 ? '99+' : unread}</em>}</Link>
        <button type="button" className="tn-ic" aria-label="Switch light or dark" onClick={flip}><Icon n={dark ? 'sun' : 'moon'} size={20} /></button>
        <details className="tn-me">
          <summary aria-label="Account menu"><span className="avatar">{name.slice(0, 1).toUpperCase()}</span><span className="tn-who"><b>{name}</b><small>{role === 'admin' ? 'Admin' : 'Sales rep'}</small></span></summary>
          <div className="tn-menu">
            <Link href="/admin/bank">My bank details</Link>
            <Link href="/" target="_blank">View sales page</Link>
            <form method="post" action="/api/admin/logout"><button>Sign out</button></form>
          </div>
        </details>
      </div>
    </header>
  );
}
