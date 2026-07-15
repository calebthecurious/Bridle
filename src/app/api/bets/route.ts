import { NextResponse } from 'next/server';
import { createRouteClient } from '@/lib/supabase/route';

// The gate's refusals. These are not errors — they are the product working.
const GATE_CODES = new Set(['CAP_REACHED', 'STOP_LOSS']);

type PlaceBetBody = {
  selection?: unknown;
  odds?: unknown;
  est_prob?: unknown;
  race_ref?: unknown;
};

export async function POST(request: Request) {
  const { supabase, user } = await createRouteClient(request);
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

  let body: PlaceBetBody;
  try {
    body = (await request.json()) as PlaceBetBody;
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  if (typeof body.odds !== 'number' || typeof body.est_prob !== 'number') {
    return NextResponse.json({ error: 'odds and est_prob must be numbers' }, { status: 400 });
  }

  const { data, error } = await supabase.rpc('place_bet', {
    p_selection: typeof body.selection === 'string' ? body.selection : null,
    p_odds: body.odds,
    p_est_prob: body.est_prob,
    p_race_ref: typeof body.race_ref === 'string' ? body.race_ref : null,
  });

  if (error) {
    if (GATE_CODES.has(error.message)) {
      return NextResponse.json({ reason: error.message }, { status: 409 });
    }
    if (error.message === 'NOT_AUTHENTICATED') {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json(data, { status: 201 });
}
