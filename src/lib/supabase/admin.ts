import { createClient as createSupabaseClient } from '@supabase/supabase-js';

/**
 * Service-role Supabase client. BYPASSES RLS — server-only, never ship to a browser.
 *
 * The guard runs at module scope, so importing this file from anywhere with a
 * `window` throws immediately rather than at first use.
 */
if (typeof window !== 'undefined') {
  throw new Error(
    'src/lib/supabase/admin.ts is server-only: it holds the service-role key, which bypasses RLS. ' +
      'Import @/lib/supabase/client (browser) or @/lib/supabase/server (Server Components) instead.',
  );
}

export function createAdminClient() {
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url) throw new Error('Missing env: SUPABASE_URL');
  if (!serviceRoleKey) throw new Error('Missing env: SUPABASE_SERVICE_ROLE_KEY');

  return createSupabaseClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
