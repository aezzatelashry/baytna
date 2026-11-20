import type { BadgeFacts } from './badges';
import type { ListItem, Meal, Offer, PlanEntry } from './types';

export interface BadgeSources {
  /** This week's list, in full. Deleted rows are left out here. */
  readonly items: readonly ListItem[];
  readonly plan: readonly PlanEntry[];
  /** The seven date keys of this week. */
  readonly weekDays: readonly string[];
  readonly offers: readonly Offer[];
  readonly customMeals: readonly Meal[];
  /** Things kept in the long pantry and on the fresh shelf. */
  readonly stockItems: number;
  readonly isLinked: boolean;
  readonly budget: number;
}

/** Counts this week's list, plan and offers into the facts the badges are judged on. */
export function badgeFacts(sources: BadgeSources): BadgeFacts {
  const items = sources.items.filter((item) => !item.deleted);
  const bought = items.filter((item) => item.bought);
  const week = new Set(sources.weekDays);
  const planned = sources.plan.filter((entry) => !entry.deleted && week.has(entry.date));
  const spent = bought.reduce((sum, item) => sum + (item.paidPrice ?? item.estPrice ?? 0), 0);
  const people = new Set(items.map((item) => item.addedBy.trim()).filter((name) => name !== ''));

  return {
    boughtItems: bought.length,
    homeBoughtItems: bought.filter((item) => item.category === 'household').length,
    plannedMeals: planned.length,
    plannedDays: new Set(planned.map((entry) => entry.date)).size,
    savedOffers: sources.offers.length,
    ownMeals: sources.customMeals.length,
    stockItems: sources.stockItems,
    addedByPeople: people.size,
    isLinked: sources.isLinked,
    spentShare: sources.budget > 0 ? spent / sources.budget : null,
  };
}
