import { describe, expect, it } from 'vitest';
import { APP_NAME, APP_TIMEZONE } from '@/lib/app';

describe('app constants', () => {
  it('names the app Bridle', () => {
    expect(APP_NAME).toBe('Bridle');
  });

  it('anchors day logic to Melbourne', () => {
    expect(APP_TIMEZONE).toBe('Australia/Melbourne');
  });
});
