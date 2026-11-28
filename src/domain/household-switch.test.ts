import { describe, expect, it } from 'vitest';

import { rowsForNewHousehold } from './household-switch';

describe('rowsForNewHousehold', () => {
  it('gives every row a fresh id and stamps it so it is pushed to the new household', () => {
    let next = 0;
    const result = rowsForNewHousehold(
      {
        items: [{ id: 'old-item', updatedAt: '2026-01-01T00:00:00.000Z', name: 'لبن' }],
        plan: [{ id: 'old-plan', updatedAt: '2026-01-01T00:00:00.000Z' }],
        offers: [{ id: 'old-offer', name: 'رز' }],
      },
      () => `new-${++next}`,
      '2026-11-28T12:00:00.000Z',
    );
    expect(result.items).toEqual([{ id: 'new-1', updatedAt: '2026-11-28T12:00:00.000Z', name: 'لبن' }]);
    expect(result.plan).toEqual([{ id: 'new-2', updatedAt: '2026-11-28T12:00:00.000Z' }]);
    expect(result.offers).toEqual([{ id: 'new-3', name: 'رز' }]);
    expect(result.offerStamps).toEqual({ 'new-3': '2026-11-28T12:00:00.000Z' });
  });
});
