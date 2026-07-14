/**
 * @vitest-environment jsdom
 *
 * `window` exists here, so this file stands in for a browser bundle.
 */
import { describe, expect, it } from 'vitest';

describe('admin client (browser context)', () => {
  it('has a window, i.e. this really is a client-side environment', () => {
    expect(typeof window).toBe('object');
  });

  it('throws on import, before any function is ever called', async () => {
    await expect(import('@/lib/supabase/admin')).rejects.toThrow(/server-only/);
  });
});
