import { NextResponse } from 'next/server';
import { createRouteClient } from '@/lib/supabase/route';

export async function GET(request: Request) {
  const { supabase, user } = await createRouteClient(request);
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

  // One RPC, one query: dashboard_today() assembles the whole snapshot server-side.
  const { data, error } = await supabase.rpc('dashboard_today');

  if (error) {
    if (error.message === 'NOT_AUTHENTICATED') {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json(data, { status: 200 });
}
