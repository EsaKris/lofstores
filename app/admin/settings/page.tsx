import { redirect } from 'next/navigation';
import { requireStaff } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
export default async function Settings(props: { searchParams: Promise<{ msg?: string }> }) {
  const q = await props.searchParams;
  if ((await requireStaff()).role !== 'admin') redirect('/admin');
  const s = await getSettings();
  return <><h1>Settings</h1>{q.msg && <p className="flash">{q.msg}</p>}
    <form method="post" action="/api/admin/action"><input type="hidden" name="do" value="settings" />
      <div className="card stack-card">{Object.entries(s.packages).map(([k, p]) => <fieldset key={k} className="fs"><legend>{p.label} ({p.qty} bottle{p.qty > 1 ? 's' : ''})</legend>
        <label>Selling price (₦)<input type="number" name={`price_${k}`} min="1" defaultValue={p.price} required /></label>
        <label>Crossed-out old price (₦)<input type="number" name={`was_${k}`} min="1" defaultValue={p.was} required /></label></fieldset>)}</div>
      <div className="card fs">
        <label>Top banner<input name="banner" maxLength={120} defaultValue={s.banner} required /></label>
        <label>Main headline<input name="headline" maxLength={90} defaultValue={s.headline} required /></label>
        <label>Text under the headline<textarea name="intro" rows={3} maxLength={300} defaultValue={s.intro} required /></label>
        <label>WhatsApp number for customers (leave empty to hide)<input name="whatsapp" inputMode="tel" placeholder="08012345678" defaultValue={s.whatsapp} /></label>
        <label>Meta Pixel ID<input name="pixel" inputMode="numeric" defaultValue={s.pixel} /></label>
        <label>Google Analytics ID<input name="ga" placeholder="G-XXXXXXXXXX" defaultValue={s.ga} /></label></div>
      <button className="btn">Save settings</button></form></>;
}
