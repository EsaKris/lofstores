import { NextResponse } from 'next/server';
import { human } from '@/lib/turnstile';
import { createOrder } from '@/lib/orders';
import { limited, ipOf } from '@/lib/ratelimit';
export async function POST(req: Request) {
  if (limited('order:' + ipOf(req), 20, 600_000)) return NextResponse.json({ error: 'Too many attempts. Please wait a few minutes.' }, { status: 429 });
  const body = await req.json().catch(() => ({}));
  if (!(await human(body['cf-turnstile-response'], ipOf(req)))) return NextResponse.json({ error: 'Please complete the security check and try again.' }, { status: 400 });
  const cookie = (n: string) => req.headers.get('cookie')?.match(new RegExp(`(?:^|; )${n}=(fb\\.[\\w.-]{1,200})`))?.[1];
  const r = await createOrder({ ...body, meta: { fbp: cookie('_fbp'), fbc: cookie('_fbc') } });
  return NextResponse.json(r, { status: r.error ? 400 : 200 });
}
