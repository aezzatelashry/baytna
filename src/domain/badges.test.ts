import { describe, expect, test } from 'vitest';

import { type BadgeFacts, evaluateBadges } from './badges';

const NOTHING: BadgeFacts = {
  boughtItems: 0,
  homeBoughtItems: 0,
  plannedMeals: 0,
  plannedDays: 0,
  savedOffers: 0,
  ownMeals: 0,
  stockItems: 0,
  addedByPeople: 0,
  isLinked: false,
  spentShare: null,
};

function earnedIds(facts: BadgeFacts): string[] {
  return evaluateBadges(facts)
    .badges.filter((badge) => badge.isEarned)
    .map((badge) => badge.id);
}

describe('evaluateBadges', () => {
  test('earns nothing on an empty week and starts at the first level', () => {
    const standing = evaluateBadges(NOTHING);
    expect(standing.badges).toHaveLength(8);
    expect(standing.earnedCount).toBe(0);
    expect(standing.xp).toBe(0);
    expect(standing.level.name).toBe('بداية');
    expect(standing.nextLevelAt).toBe(150);
  });

  test('smart shopper: two items bought within the budget', () => {
    expect(earnedIds({ ...NOTHING, boughtItems: 2, spentShare: 0.6 })).toContain('smart-shopper');
  });

  test('smart shopper: two items bought over the budget does not count', () => {
    expect(earnedIds({ ...NOTHING, boughtItems: 2, spentShare: 1.2 })).not.toContain('smart-shopper');
  });

  test('smart shopper: three saved offers are enough without any purchase', () => {
    expect(earnedIds({ ...NOTHING, savedOffers: 3 })).toContain('smart-shopper');
  });

  test('deal hunter needs five saved offers', () => {
    expect(earnedIds({ ...NOTHING, savedOffers: 4 })).not.toContain('deal-hunter');
    expect(earnedIds({ ...NOTHING, savedOffers: 5 })).toContain('deal-hunter');
  });

  test('chef: seven planned meals, or an own dish with four meals planned', () => {
    expect(earnedIds({ ...NOTHING, plannedMeals: 7 })).toContain('chef');
    expect(earnedIds({ ...NOTHING, ownMeals: 1, plannedMeals: 4 })).toContain('chef');
    expect(earnedIds({ ...NOTHING, ownMeals: 1, plannedMeals: 3 })).not.toContain('chef');
  });

  test('week planner: meals on three different days', () => {
    expect(earnedIds({ ...NOTHING, plannedDays: 2 })).not.toContain('week-planner');
    expect(earnedIds({ ...NOTHING, plannedDays: 3 })).toContain('week-planner');
  });

  test('budget guardian: five bought and under 85 percent of the budget', () => {
    expect(earnedIds({ ...NOTHING, boughtItems: 5, spentShare: 0.85 })).not.toContain('budget-guardian');
    expect(earnedIds({ ...NOTHING, boughtItems: 5, spentShare: 0.8 })).toContain('budget-guardian');
    expect(earnedIds({ ...NOTHING, boughtItems: 4, spentShare: 0.5 })).not.toContain('budget-guardian');
  });

  test('family spirit: items from two people, or a linked household', () => {
    expect(earnedIds({ ...NOTHING, addedByPeople: 2 })).toContain('family-spirit');
    expect(earnedIds({ ...NOTHING, isLinked: true })).toContain('family-spirit');
    expect(earnedIds({ ...NOTHING, addedByPeople: 1 })).not.toContain('family-spirit');
  });

  test('no waste: five things kept in the home stock', () => {
    expect(earnedIds({ ...NOTHING, stockItems: 5 })).toContain('no-waste');
    expect(earnedIds({ ...NOTHING, stockItems: 4 })).not.toContain('no-waste');
  });

  test('home manager: three household items bought', () => {
    expect(earnedIds({ ...NOTHING, homeBoughtItems: 3 })).toContain('home-manager');
  });

  test('progress is a fraction of the way, capped at one', () => {
    const planner = evaluateBadges({ ...NOTHING, plannedDays: 1 }).badges.find((badge) => badge.id === 'week-planner');
    expect(planner?.fraction).toBeCloseTo(1 / 3);
    const hunter = evaluateBadges({ ...NOTHING, savedOffers: 40 }).badges.find((badge) => badge.id === 'deal-hunter');
    expect(hunter?.fraction).toBe(1);
  });

  test('xp adds up and moves the family up a level', () => {
    // Five saved offers earn two badges: smart shopper 200 and deal hunter 150. The planner adds 120.
    const standing = evaluateBadges({ ...NOTHING, savedOffers: 5, plannedDays: 3 });
    expect(standing.xp).toBe(470);
    expect(standing.level.name).toBe('خبير البيت');
    expect(standing.nextLevelAt).toBe(700);
    // The two offer badges alone are 350 points: the second level, short of 400.
    expect(evaluateBadges({ ...NOTHING, savedOffers: 5 }).level.name).toBe('متسوّق');
  });

  test('the top level has no next step', () => {
    const everything: BadgeFacts = {
      boughtItems: 9,
      homeBoughtItems: 9,
      plannedMeals: 9,
      plannedDays: 7,
      savedOffers: 9,
      ownMeals: 2,
      stockItems: 9,
      addedByPeople: 3,
      isLinked: true,
      spentShare: 0.5,
    };
    const standing = evaluateBadges(everything);
    expect(standing.earnedCount).toBe(8);
    expect(standing.level.name).toBe('نجم العيلة');
    expect(standing.nextLevelAt).toBeNull();
  });
});
