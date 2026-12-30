import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from './db';
export type Staff = { id: string; name: string; role: 'admin' | 'rep' };
export async function getStaff(): Promise<Staff | null> {
  const t = (await cookies()).get('sb-at')?.value;
  if (!t) return null;
  const { data: { user } } = await db.auth.getUser(t);
  if (!user) return null;
  const { data } = await db.from('staff').select('id,name,role').eq('id', user.id).eq('active', true).maybeSingle();
  return data as Staff | null;
}
export async function requireStaff() { const s = await getStaff(); if (!s) redirect('/login'); return s; }
