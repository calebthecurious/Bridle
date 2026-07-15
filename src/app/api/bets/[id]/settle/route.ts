import { NextResponse } from 'next/server';
import { createRouteClient } from '@/lib/supabase/route';

// Domain error -> HTTP status. TAG_REQUIRED is 422 per spec; the rest are mapped to
// the nearest honest status so a client can tell "you did it wrong" from "gone".
const STATUS_BY_CODE: Record<string, number> = {
  TAG_REQUIRED: 422,
  TYPE_NOT_IMPLEMENTED: 422,
  BAD_RESULT: 422,
  BET_NOT_FOUND: 404,
  NOT_AUTHENTICATED: 401,
};

type SettleBody = {
  result?: unknown;
  review_tag?: unknown;
  finish_position?: unknown;
};

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await createRouteClient(request);
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

  let body: SettleBody;
  try {
    body = (await request.json()) as SettleBody;
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  if (typeof body.result !== 'string') {
    return NextResponse.json({ error: 'result is required' }, { status: 400 });
  }

  const { data, error } = await supabase.rpc('settle_bet', {
    p_bet_id: id,
    p_result: body.result,
    p_review_tag: typeof body.review_tag === 'string' ? body.review_tag : null,
    p_finish_position: typeof body.finish_position === 'number' ? body.finish_position : null,
  });

  if (error) {
    const status = STATUS_BY_CODE[error.message];
    if (status) return NextResponse.json({ reason: error.message }, { status });
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json(data, { status: 200 });
}
