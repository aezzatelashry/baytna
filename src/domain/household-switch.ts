import type { Stamps } from './stamped-sync';

interface HasId {
  readonly id: string;
}

export interface SwitchedRows<I extends HasId, P extends HasId, O extends HasId> {
  readonly items: I[];
  readonly plan: P[];
  readonly offers: O[];
  readonly offerStamps: Stamps;
}

/**
 * Gives every list item, plan entry and offer a new id when the phone moves to another household.
 * Those tables are keyed by id alone, so pushing the old ids into the new household would try to
 * overwrite rows that still belong to the old one; the server refuses that and sync stopped for good.
 * Every row is stamped `stamp`, so the first sync in the new household sends all of them.
 */
export function rowsForNewHousehold<I extends HasId, P extends HasId, O extends HasId>(
  rows: { items: readonly I[]; plan: readonly P[]; offers: readonly O[] },
  newId: () => string,
  stamp: string,
): SwitchedRows<I, P, O> {
  const items = rows.items.map((item) => ({ ...item, id: newId(), updatedAt: stamp }));
  const plan = rows.plan.map((entry) => ({ ...entry, id: newId(), updatedAt: stamp }));
  const offers = rows.offers.map((offer) => ({ ...offer, id: newId() }));
  return { items, plan, offers, offerStamps: Object.fromEntries(offers.map((offer) => [offer.id, stamp])) };
}
