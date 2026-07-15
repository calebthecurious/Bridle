import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient, User } from '@supabase/supabase-js';

/**
 * Supabase client for Route Handlers, authenticating either way:
 *
 *  - `Authorization: Bearer <access_token>` — API clients and curl. The token is
 *    forwarded to PostgREST, so RLS and auth.uid() resolve to that user.
 *  - session cookies — the browser, via @supabase/ssr.
 *
 * Returns the resolved user (or null). Routes turn null into a 401.
 */
export async function createRouteClient(
  request: Request,
): Promise<{ supabase: SupabaseClient; user: User | null }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url) throw new Error('Missing env: NEXT_PUBLIC_SUPABASE_URL');
  if (!anonKey) throw new Error('Missing env: NEXT_PUBLIC_SUPABASE_ANON_KEY');

  const authHeader = request.headers.get('Authorization') ?? '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : null;

  if (bearer) {
    const supabase = createServerClient(url, anonKey, {
      cookies: { getAll: () => [], setAll: () => {} },
      global: { headers: { Authorization: `Bearer ${bearer}` } },
    });
    // Validate the token itself, not a cookie session.
    const {
      data: { user },
    } = await supabase.auth.getUser(bearer);
    return { supabase, user };
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) cookieStore.set(name, value, options);
        } catch {
          // Read-only cookie context; ignore.
        }
      },
    },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}
