import { describe, expect, test } from 'vitest';

import { badgeFacts, type BadgeSources } from './badge-facts';
import type { ListItem, PlanEntry } from './types';

function item(patch: Partial<ListItem>): ListItem {
  return {
    id: 'i',
    updatedAt: '2026-11-20T00:00:00Z',
    deleted: false,
    weekStart: '2026-11-15',
    name: 'رز',
    qty: 1,
    unit: 'كيلو',
    category: 'pantry',
    estPrice: 10,
    paidPrice: null,
    bought: false,
    mealId: null,
    addedBy: 'أحمد',
    ...patch,
  };
}

function entry(date: string, patch: Partial<PlanEntry> = {}): PlanEntry {
  return { id: date, updatedAt: '2026-11-20T00:00:00Z', deleted: false, date, slot: 'lunch', mealId: 'm', ...patch };
}

const BASE: BadgeSources = {
  items: [],
  plan: [],
  weekDays: ['2026-11-15', '2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21'],
  offers: [],
  customMeals: [],
  stockItems: 0,
  isLinked: false,
  budget: 500,
};

describe('badgeFacts', () => {
  test('counts bought items, household items and the share of the budget spent', () => {
    const facts = badgeFacts({
      ...BASE,
      items: [
        item({ id: '1', bought: true, paidPrice: 100, category: 'household' }),
        item({ id: '2', bought: true, paidPrice: null, estPrice: 50 }),
        item({ id: '3', bought: false }),
      ],
    });
    expect(facts.boughtItems).toBe(2);
    expect(facts.homeBoughtItems).toBe(1);
    expect(facts.spentShare).toBeCloseTo(0.3);
  });

  test('has no spent share when there is no budget', () => {
    expect(badgeFacts({ ...BASE, budget: 0 }).spentShare).toBeNull();
  });

  test('ignores deleted items and counts each person once', () => {
    const facts = badgeFacts({
      ...BASE,
      items: [
        item({ id: '1', addedBy: 'أحمد' }),
        item({ id: '2', addedBy: 'أحمد' }),
        item({ id: '3', addedBy: 'منى' }),
        item({ id: '4', addedBy: 'سارة', deleted: true }),
        item({ id: '5', addedBy: '  ' }),
      ],
    });
    expect(facts.addedByPeople).toBe(2);
  });

  test('counts planned meals and days from this week only', () => {
    const facts = badgeFacts({
      ...BASE,
      plan: [
        entry('2026-11-15'),
        entry('2026-11-15', { id: 'b', slot: 'dinner' }),
        entry('2026-11-17'),
        entry('2026-11-30'),
        entry('2026-11-16', { deleted: true }),
      ],
    });
    expect(facts.plannedMeals).toBe(3);
    expect(facts.plannedDays).toBe(2);
  });

  test('carries the stock, the link and the saved offers through', () => {
    const facts = badgeFacts({ ...BASE, stockItems: 4, isLinked: true });
    expect(facts.stockItems).toBe(4);
    expect(facts.isLinked).toBe(true);
    expect(facts.savedOffers).toBe(0);
  });
});
