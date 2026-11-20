import { describe, expect, test } from 'vitest';

import { LEFTOVERS_ID } from './meals';
import { plannedMealIds } from './starter';
import type { PlanEntry } from './types';

const DAYS = ['2026-11-15', '2026-11-16', '2026-11-17'];

function entry(date: string, mealId: string, patch: Partial<PlanEntry> = {}): PlanEntry {
  return { id: `${date}-${mealId}`, updatedAt: '2026-11-20T00:00:00Z', deleted: false, date, slot: 'lunch', mealId, ...patch };
}

describe('plannedMealIds', () => {
  test('lists each planned meal once, in the order the week reaches it', () => {
    const plan = [entry('2026-11-16', 'b'), entry('2026-11-15', 'a'), entry('2026-11-17', 'a'), entry('2026-11-17', 'c', { slot: 'dinner' })];
    expect(plannedMealIds(plan, DAYS)).toEqual(['a', 'b', 'c']);
  });

  test('leaves out meals planned for other weeks and deleted entries', () => {
    const plan = [entry('2026-11-15', 'a'), entry('2026-11-30', 'z'), entry('2026-11-16', 'y', { deleted: true })];
    expect(plannedMealIds(plan, DAYS)).toEqual(['a']);
  });

  test('leaves out leftovers, which have no ingredients to buy', () => {
    expect(plannedMealIds([entry('2026-11-15', LEFTOVERS_ID), entry('2026-11-16', 'a')], DAYS)).toEqual(['a']);
  });

  test('gives nothing for an empty plan', () => {
    expect(plannedMealIds([], DAYS)).toEqual([]);
  });
});
