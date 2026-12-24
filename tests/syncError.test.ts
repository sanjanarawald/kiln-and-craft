import { describe, expect, it } from 'vitest';
import { describeSyncError } from '@/lib/syncError';

describe('database warning', () => {
  it('only mentions an unsaved change when saving failed', () => {
    expect(describeSyncError({ code: 'unavailable' }, 'load')).toBe(
      'Some information could not be loaded. Check your connection and try again.'
    );
    expect(describeSyncError({ code: 'permission-denied' }, 'save')).toBe(
      'Your last change was not saved. The database refused access.'
    );
  });

  it('copes with errors that carry no code', () => {
    expect(describeSyncError(null, 'load')).toContain('Check your connection');
  });
});
