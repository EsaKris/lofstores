'use client';
import { useEffect, useState } from 'react';
import Script from 'next/script';
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
import { PACKAGES, STATES, naira } from '@/lib/config';
import type { Packs } from '@/lib/settings';

export function Countdown({ endsAt }: { endsAt: string | null }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => { if (!endsAt) return; const tick = () => setLeft(Math.max(0, Math.floor((+new Date(endsAt) - Date.now()) / 1000))); tick(); const i = setInterval(tick, 1000); return () => clearInterval(i); }, [endsAt]);
  if (!endsAt || left === null) return null;
  if (!left) return <p className="mid"><b>This countdown offer has ended.</b></p>;
  return <div className="mid"><b>Your special Bio-Oil offer ends in:</b><div className="clock">{[[Math.floor(left / 3600), 'Hours'], [Math.floor(left / 60) % 60, 'Minutes'], [left % 60, 'Seconds']].map(([n, l]) => <b key={l}>{String(n).padStart(2, '0')}<small>{l}</small></b>)}</div></div>;
}

export type Sale = { state: string; package: keyof typeof PACKAGES };
export function Toasts({ sales, demo }: { sales: Sale[]; demo: boolean }) {
  const [now, setNow] = useState<Sale | null>(null);
  useEffect(() => {
    let i = 0, t: any;
    const next = () => { if (i >= sales.length) return; setNow(sales[i++]); t = setTimeout(() => { setNow(null); t = setTimeout(next, 8000 + Math.random() * 8000); }, 5000); };
    t = setTimeout(next, 8000); return () => clearTimeout(t);
  }, [sales]);
  if (!now) return null;
  const p = PACKAGES[now.package];
  return <div className="toast" role="status"><b>{demo ? 'SAMPLE (demo only)' : 'Recent order'}</b><br />A customer in {now.state} ordered {p.qty} bottle(s) of Bio-Oil 200ml.</div>;
}

export function OfferAndForm({ packages: PACKS }: { packages: Packs }) {
  const [pkg, setPkg] = useState<keyof typeof PACKAGES>('popular'), [busy, setBusy] = useState(false), [error, setError] = useState(''), [done, setDone] = useState('');
  const p = PACKS[pkg];
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const r = await fetch('/api/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...Object.fromEntries(new FormData(e.currentTarget)), package: pkg, price: p.price }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error); setDone(d.number); (window as any).gtag?.('event', 'generate_lead', { value: p.price, currency: 'NGN' }); (window as any).fbq?.('track', 'Lead', { value: p.price, currency: 'NGN' }, { eventID: d.number });
    } catch (x: any) { setError(x.message && !/fetch|JSON/.test(x.message) ? x.message : 'Your order was not sent. Check your connection and try again.'); }
    (window as any).turnstile?.reset();
    setBusy(false);
  }
  return <>
    <section id="offers"><h2>Choose your Bio-Oil package</h2><div className="cols">
      {(Object.keys(PACKS) as (keyof typeof PACKAGES)[]).map(k => { const o = PACKS[k]; return <div key={k} className={`box mid${k === 'popular' ? ' best' : ''}`}>
        {k !== 'single' && <span className="tag">{k === 'popular' ? 'Most popular: ' : ''}{o.label}</span>}
        <h3>{o.qty} bottle{o.qty > 1 ? 's' : ''}, 200ml each</h3>
        <div className="bottles">{Array.from({ length: o.qty }, (_, i) => <i key={i} className={i >= o.qty - o.free ? 'free' : ''}>{i >= o.qty - o.free ? 'FREE' : ''}</i>)}</div>
        <s>{naira(o.was)}</s><div className="price">{naira(o.price)}</div><b>You save {naira(o.was - o.price)}</b>
        <a className="cta" href="#order" onClick={() => setPkg(k)}>{k === 'single' ? 'Order 1 bottle' : `Get ${o.qty} bottles`}</a></div>; })}
    </div></section>
    <section id="order">{done ? <div className="box mid" role="status"><h2>Order received</h2><p>Your order number is <b>{done}</b>. Our representative will call to confirm it before dispatch. You pay when it is delivered.</p></div> : <>
      <h2>Order now, pay on delivery</h2>
      <form onSubmit={send}>
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: -9999 }} />
        <label>Full name<input name="name" required minLength={3} autoComplete="name" /></label>
        <label>Phone number<input name="phone" type="tel" required placeholder="08012345678" autoComplete="tel" /></label>
        <label>Alternative phone (optional)<input name="alt_phone" type="tel" /></label>
        <label>Email (optional)<input name="email" type="email" autoComplete="email" /></label>
        <label>State<select name="state" required defaultValue=""><option value="" disabled>Choose your state</option>{STATES.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Full delivery address<textarea name="address" rows={3} required minLength={6} /></label>
        {(Object.keys(PACKS) as (keyof typeof PACKAGES)[]).map(k => <label key={k} className={`pick${pkg === k ? ' on' : ''}`}><input type="radio" name="pick" checked={pkg === k} onChange={() => setPkg(k)} />{PACKS[k].label}, {PACKS[k].qty} bottle(s): {naira(PACKS[k].price)}</label>)}
        <div className="box" aria-live="polite">Bio-Oil Skincare Oil 200ml<br />Bottles you receive: <b>{p.qty}</b> (free: {p.free})<br />Original value: <s>{naira(p.was)}</s><br />Package price: {naira(p.price)}<br />You save: {naira(p.was - p.price)}<br /><b>Total to pay on delivery: {naira(p.price)}</b></div>
        {error && <p role="alert" style={{ color: '#bf4708', fontWeight: 700 }}>{error}</p>}
        {SITE_KEY && <><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" /><div className="cf-turnstile" data-sitekey={SITE_KEY} /></>}
        <button className="cta" disabled={busy}>{busy ? 'Sending your order…' : 'Complete my order'}</button>
        <small>We use your details only to confirm and deliver your order.</small>
      </form></>}</section>
  </>;
}
