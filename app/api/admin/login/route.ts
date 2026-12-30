
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { db } from '@/lib/db';
import { limited, ipOf } from '@/lib/ratelimit';

export async function POST(req: Request) {
  if (limited('login:' + ipOf(req), 10, 10 * 60_000)) {
    return new Response('Too many attempts. Try again in a few minutes.', {
      status: 429
    });
  }

  const f = await req.formData();
  const who = String(f.get('email') || '').trim().toLowerCase().slice(0, 160);

  if (limited('login-acct:' + who, 8, 15 * 60_000)) {
    return new Response('Too many attempts. Try again in a few minutes.', {
      status: 429
    });
  }

  const anon = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } }
  );

  const { data, error } = await anon.auth.signInWithPassword({
    email: who,
    password: String(f.get('password') || '').slice(0, 200)
  });

  if (error || !data.session) {
    console.error('LOGIN AUTH ERROR:', error?.message);

    return new Response(
      'AUTH ERROR: ' + (error?.message || 'No session returned'),
      { status: 401 }
    );
  }

  const { data: staff, error: staffError } = await db
    .from('staff')
    .select('id, active')
    .eq('id', data.user.id)
    .eq('active', true)
    .maybeSingle();

  if (staffError) {
    console.error('STAFF QUERY ERROR:', staffError.message);

    return new Response(
      'STAFF DATABASE ERROR: ' + staffError.message,
      { status: 500 }
    );
  }

  if (!staff) {
    return new Response(
      'STAFF ERROR: No active staff record found.',
      { status: 403 }
    );
  }

  const res = NextResponse.redirect(new URL('/admin', req.url), 303);

  res.cookies.set('sb-at', data.session.access_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: data.session.expires_in
  });

  res.cookies.set('sb-rt', data.session.refresh_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30
  });

  return res;
}
