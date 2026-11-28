import { describe, expect, it } from 'vitest';

import { mergeRows } from './merge-rows';

const row = (id: string, updatedAt: string) => ({ id, updatedAt, deleted: false });

describe('mergeRows', () => {
  it('keeps the same array when the pull brings nothing new, so it does not start another sync', () => {
    const local = [row('a', '2026-11-28T10:00:00.000Z')];
    expect(mergeRows(local, [])).toBe(local);
    expect(mergeRows(local, [row('a', '2026-11-28T09:00:00.000Z')])).toBe(local);
  });

  it('takes the newer remote row and adds unknown ones', () => {
    const local = [row('a', '2026-11-28T10:00:00.000Z')];
    const merged = mergeRows(local, [row('a', '2026-11-28T11:00:00.000Z'), row('b', '2026-11-28T08:00:00.000Z')]);
    expect(merged).not.toBe(local);
    expect(merged.map((r) => [r.id, r.updatedAt])).toEqual([
      ['a', '2026-11-28T11:00:00.000Z'],
      ['b', '2026-11-28T08:00:00.000Z'],
    ]);
  });
});
