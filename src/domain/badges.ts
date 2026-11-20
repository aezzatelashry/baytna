/**
 * Family badges. Each one is earned from what the family already did this week, so there is
 * nothing to tick by hand and nothing to store: the standing is worked out again every time.
 */

export type BadgeTier = 'bronze' | 'silver' | 'gold';

export const BADGE_TIER_LABELS: Record<BadgeTier, string> = {
  bronze: 'برونزي',
  silver: 'فضي',
  gold: 'ذهبي',
};

/** What the week looks like, counted by the caller from the list, the plan and the offers. */
export interface BadgeFacts {
  /** Items bought this week. */
  readonly boughtItems: number;
  /** Household and cleaning items bought this week. */
  readonly homeBoughtItems: number;
  /** Meals in this week's plan. */
  readonly plannedMeals: number;
  /** Different days that have a meal in this week's plan. */
  readonly plannedDays: number;
  /** Offers kept in the offers screen. */
  readonly savedOffers: number;
  /** Dishes the family added itself. */
  readonly ownMeals: number;
  /** Things kept in the home stock: the long pantry and the fresh shelf. */
  readonly stockItems: number;
  /** Different people who added items to this week's list. */
  readonly addedByPeople: number;
  /** This phone is linked to a family account. */
  readonly isLinked: boolean;
  /** Spent over the week's budget, or null when no budget is set. */
  readonly spentShare: number | null;
}

export interface Badge {
  readonly id: string;
  readonly title: string;
  readonly how: string;
  readonly tier: BadgeTier;
  readonly xp: number;
  /** How far along, from 0 to 1. */
  readonly fraction: number;
  readonly isEarned: boolean;
}

export interface Level {
  readonly name: string;
  readonly from: number;
}

export interface Standing {
  readonly badges: readonly Badge[];
  readonly earnedCount: number;
  readonly xp: number;
  readonly level: Level;
  /** Points at which the next level starts, or null at the top. */
  readonly nextLevelAt: number | null;
}

export const LEVELS: readonly Level[] = [
  { name: 'بداية', from: 0 },
  { name: 'متسوّق', from: 150 },
  { name: 'خبير البيت', from: 400 },
  { name: 'نجم العيلة', from: 700 },
];

const BUDGET_GUARD_SHARE = 0.85;

interface BadgeSpec {
  readonly id: string;
  readonly title: string;
  readonly how: string;
  readonly tier: BadgeTier;
  readonly xp: number;
  /** How far along the week is, from 0 to 1. One means earned. */
  readonly progress: (facts: BadgeFacts) => number;
}

function ratio(value: number, target: number): number {
  return Math.min(1, Math.max(0, value / target));
}

/** Counts only while the money held: an item bought over the budget does not earn the badge. */
function withinBudget(facts: BadgeFacts, share: number, inclusive: boolean): boolean {
  if (facts.spentShare === null) return false;
  return inclusive ? facts.spentShare <= share : facts.spentShare < share;
}

const SPECS: readonly BadgeSpec[] = [
  {
    id: 'smart-shopper',
    title: 'المتسوّق الذكي',
    how: 'اشتري صنفين جوه الميزانية، أو احفظ 3 عروض.',
    tier: 'gold',
    xp: 200,
    progress: (f) =>
      Math.max(withinBudget(f, 1, true) ? ratio(f.boughtItems, 2) : 0, ratio(f.savedOffers, 3)),
  },
  {
    id: 'chef',
    title: 'الشيف المبدع',
    how: 'جدول 7 وجبات في الأسبوع، أو أضف أكلة من عندك مع 4 وجبات.',
    tier: 'gold',
    xp: 220,
    progress: (f) => Math.max(ratio(f.plannedMeals, 7), f.ownMeals >= 1 ? ratio(f.plannedMeals, 4) : 0),
  },
  {
    id: 'deal-hunter',
    title: 'صيّاد العروض',
    how: 'احفظ 5 عروض للمقارنة.',
    tier: 'silver',
    xp: 150,
    progress: (f) => ratio(f.savedOffers, 5),
  },
  {
    id: 'budget-guardian',
    title: 'حارس الميزانية',
    how: 'اشتري 5 أصناف وفضّل المصروف أقل من 85% من الميزانية.',
    tier: 'gold',
    xp: 180,
    progress: (f) => (withinBudget(f, BUDGET_GUARD_SHARE, false) ? ratio(f.boughtItems, 5) : 0),
  },
  {
    id: 'week-planner',
    title: 'منظّم الأسبوع',
    how: 'وزّع الوجبات على 3 أيام مختلفة.',
    tier: 'bronze',
    xp: 120,
    progress: (f) => ratio(f.plannedDays, 3),
  },
  {
    id: 'family-spirit',
    title: 'روح العيلة',
    how: 'خلّي اتنين يضيفوا أصناف للقائمة، أو اربط حساب العيلة.',
    tier: 'silver',
    xp: 140,
    progress: (f) => (f.isLinked ? 1 : ratio(f.addedByPeople, 2)),
  },
  {
    id: 'no-waste',
    title: 'حافظ النعمة',
    how: 'سجّل 5 حاجات في مخزون البيت.',
    tier: 'bronze',
    xp: 110,
    progress: (f) => ratio(f.stockItems, 5),
  },
  {
    id: 'home-manager',
    title: 'مدبّر البيت',
    how: 'اشتري 3 من مستلزمات البيت أو المنظفات.',
    tier: 'silver',
    xp: 130,
    progress: (f) => ratio(f.homeBoughtItems, 3),
  },
];

function levelFor(xp: number): Level {
  return LEVELS.reduce((reached, level) => (xp >= level.from ? level : reached), LEVELS[0]);
}

/** Works out every badge, the points they add up to and the level those points reach. */
export function evaluateBadges(facts: BadgeFacts): Standing {
  const badges = SPECS.map((spec): Badge => {
    const fraction = Math.min(1, spec.progress(facts));
    return {
      id: spec.id,
      title: spec.title,
      how: spec.how,
      tier: spec.tier,
      xp: spec.xp,
      fraction,
      isEarned: fraction >= 1,
    };
  });
  const earned = badges.filter((badge) => badge.isEarned);
  const xp = earned.reduce((sum, badge) => sum + badge.xp, 0);
  const level = levelFor(xp);
  const next = LEVELS.find((candidate) => candidate.from > level.from);
  return { badges, earnedCount: earned.length, xp, level, nextLevelAt: next ? next.from : null };
}
