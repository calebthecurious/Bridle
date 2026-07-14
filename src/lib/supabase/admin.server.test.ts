/**
 * @vitest-environment node
 *
 * No `window` here, so this stands in for the server. Guards against a guard
 * that just throws unconditionally and passes admin.test.ts by accident.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('admin client (server context)', () => {
  it('imports cleanly when there is no window', async () => {
    const mod = await import('@/lib/supabase/admin');
    expect(mod.createAdminClient).toBeTypeOf('function');
  });

  it('constructs a client when the service-role env vars are present', async () => {
    vi.stubEnv('SUPABASE_URL', 'http://127.0.0.1:54321');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-service-role-key');

    const { createAdminClient } = await import('@/lib/supabase/admin');
    expect(createAdminClient()).toHaveProperty('from');
  });

  it('refuses to construct without the service-role key', async () => {
    vi.stubEnv('SUPABASE_URL', 'http://127.0.0.1:54321');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');

    const { createAdminClient } = await import('@/lib/supabase/admin');
    expect(() => createAdminClient()).toThrow(/SUPABASE_SERVICE_ROLE_KEY/);
  });
});
