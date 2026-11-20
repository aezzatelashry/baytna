import { describe, expect, test } from 'vitest';

import { ROAD_FACTOR, roundTripFromHere, shopDraftsFromPlaces } from './nearby-shops';
import type { NearbyPlace } from './places';

function place(name: string, km: number | null, id = name): NearbyPlace {
  return { placeId: id, name, lat: 24.7, lng: 46.7, openNow: null, km, minutes: null };
}

describe('roundTripFromHere', () => {
  test('lengthens the straight line to a road and doubles it for the way back', () => {
    const trip = roundTripFromHere(place('بنده', 2));
    expect(trip.km).toBeCloseTo(2 * ROAD_FACTOR * 2, 5);
    // 5.2 km at 30 km/h is about 10 minutes.
    expect(trip.minutes).toBe(10);
  });

  test('prefers the minutes the server measured, doubled', () => {
    expect(roundTripFromHere({ ...place('بنده', 2), minutes: 7 }).minutes).toBe(14);
  });

  test('has no trip for a place with an unknown distance', () => {
    expect(roundTripFromHere(place('بنده', null))).toEqual({ km: null, minutes: null });
  });
});

describe('shopDraftsFromPlaces', () => {
  test('the nearest branch is the usual shop, so it adds no extra driving', () => {
    const [first] = shopDraftsFromPlaces([place('بنده', 1, 'a'), place('كارفور', 3, 'b')], []);
    expect(first.name).toBe('بنده');
    expect(first.extraKm).toBe(0);
    expect(first.extraMinutes).toBe(0);
  });

  test('a farther shop adds the difference in road distance, there and back', () => {
    const drafts = shopDraftsFromPlaces([place('بنده', 1, 'a'), place('كارفور', 3, 'b')], []);
    const carrefour = drafts.find((draft) => draft.name === 'كارفور');
    // (3 - 1) km straight, times the road factor, there and back.
    expect(carrefour?.extraKm).toBeCloseTo(2 * ROAD_FACTOR * 2, 1);
    expect(carrefour?.extraMinutes).toBeGreaterThan(0);
  });

  test('keeps only the nearest branch of each chain', () => {
    const drafts = shopDraftsFromPlaces([place('بنده', 4, 'far'), place('بنده', 1, 'near'), place('بنده', 2, 'mid')], []);
    expect(drafts).toHaveLength(1);
    expect(drafts[0].note).toContain('1');
  });

  test('skips a chain the family already has, matching names loosely', () => {
    const drafts = shopDraftsFromPlaces([place('اسواق العثيم', 2), place('بنده', 3)], ['العثيم']);
    expect(drafts.map((draft) => draft.name)).toEqual(['بنده']);
  });

  test('leaves out places with no known distance', () => {
    expect(shopDraftsFromPlaces([place('بنده', null)], [])).toEqual([]);
  });

  test('gives nothing for no places', () => {
    expect(shopDraftsFromPlaces([], [])).toEqual([]);
  });
});
