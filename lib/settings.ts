import { db } from './db';
import { PACKAGES, type PackageKey } from './config';
export type Packs = Record<PackageKey, { label: string; qty: number; free: number; was: number; price: number }>;
export const DEFAULTS = { banner: 'Bio-Oil offer: get more bottles for less. Pay on delivery.', headline: 'Give your skin the care it deserves!',
  intro: 'Original Bio-Oil Skincare Oil 200ml helps improve the appearance of scars, stretch marks and uneven skin tone while keeping your skin moisturised.',
  whatsapp: '', ga: process.env.NEXT_PUBLIC_GA_ID || '', pixel: process.env.NEXT_PUBLIC_META_PIXEL_ID || '', packages: PACKAGES as Packs };
let last: typeof DEFAULTS = DEFAULTS;   // used if the database cannot be read
export async function getSettings(): Promise<typeof DEFAULTS> {
  const { data, error } = await db.from('settings').select('data').abortSignal(AbortSignal.timeout(5000)).maybeSingle();
  if (error) return last;
  const d: any = (data as any)?.data || {};
  const packages = Object.fromEntries(Object.entries(PACKAGES).map(([k, p]) => [k, { ...p, ...d.packages?.[k] }])) as Packs;
  return (last = { ...DEFAULTS, ...d, packages });
}
