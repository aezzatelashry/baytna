import { LEFTOVERS_ID } from './meals';
import type { PlanEntry } from './types';

/**
 * The meals in this week's plan, each once, in the order the days reach them. These are the
 * meals whose ingredients go on the list when a family starts the week with a ready plan.
 */
export function plannedMealIds(plan: readonly PlanEntry[], weekDays: readonly string[]): string[] {
  const dayOrder = new Map(weekDays.map((day, index) => [day, index]));
  const inWeek = plan
    .filter((entry) => !entry.deleted && entry.mealId !== LEFTOVERS_ID && dayOrder.has(entry.date))
    .sort((a, b) => (dayOrder.get(a.date) ?? 0) - (dayOrder.get(b.date) ?? 0));
  return [...new Set(inWeek.map((entry) => entry.mealId))];
}
