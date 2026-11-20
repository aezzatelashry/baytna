import { normalizeName } from './budget';
import type { NearbyPlace } from './places';

/** Roads are longer than the straight line between two points. A fair city average. */
export const ROAD_FACTOR = 1.3;
/** Average speed of a city drive, in km/h, for when the server did not measure the time. */
export const CITY_KMH = 30;

const MINUTES_PER_HOUR = 60;

/** A shop ready to be added to "my shops". Same fields the add-shop form fills in. */
export interface ShopDraft {
  readonly name: string;
  readonly note: string;
  readonly extraKm: number;
  readonly extraMinutes: number;
}

interface Chain {
  readonly label: string;
  /** Lower-case spellings a branch's name or a saved shop's name may carry. */
  readonly aliases: readonly string[];
}

const CHAINS: readonly Chain[] = [
  { label: 'بنده', aliases: ['بنده', 'panda'] },
  { label: 'أسواق العثيم', aliases: ['العثيم', 'othaim'] },
  { label: 'كارفور', aliases: ['carrefour', 'كارفور'] },
  { label: 'لولو', aliases: ['lulu', 'لولو'] },
  { label: 'أسواق التميمي', aliases: ['التميمي', 'tamimi'] },
  { label: 'الدانوب', aliases: ['danube', 'الدانوب'] },
  { label: 'أسواق المزرعة', aliases: ['المزرعة'] },
];

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function chainOf(name: string): Chain | null {
  const lowered = normalizeName(name);
  return CHAINS.find((chain) => chain.aliases.some((alias) => lowered.includes(alias))) ?? null;
}

/**
 * The round trip from where the phone is to this place: the road distance there and back,
 * and the time. The server's measured minutes win over the average-speed estimate.
 */
export function roundTripFromHere(place: Pick<NearbyPlace, 'km' | 'minutes'>): {
  readonly km: number | null;
  readonly minutes: number | null;
} {
  if (place.km === null) return { km: null, minutes: null };
  const km = place.km * ROAD_FACTOR * 2;
  const minutes = place.minutes === null ? (km / CITY_KMH) * MINUTES_PER_HOUR : place.minutes * 2;
  return { km, minutes: Math.round(minutes) };
}

/**
 * Turns shops found near the phone into entries for "my shops". The nearest branch is taken
 * as the usual shop, so it adds no driving; each other chain adds the extra road distance
 * there and back, and the time that takes. One branch per chain, the nearest, and no chain
 * the family already has.
 */
export function shopDraftsFromPlaces(places: readonly NearbyPlace[], existingNames: readonly string[]): ShopDraft[] {
  const known = places
    .filter((place): place is NearbyPlace & { km: number } => place.km !== null)
    .sort((a, b) => a.km - b.km);
  const nearestRoadKm = known[0] ? known[0].km * ROAD_FACTOR : 0;
  const existing = existingNames.map(normalizeName);

  const seen = new Set<string>();
  return known.flatMap((place): ShopDraft[] => {
    const chain = chainOf(place.name);
    const label = chain ? chain.label : place.name.trim();
    const key = chain ? chain.label : normalizeName(place.name);
    if (seen.has(key)) return [];
    seen.add(key);

    const isSaved = existing.some(
      (saved) =>
        saved !== '' &&
        (chain ? chain.aliases.some((alias) => saved.includes(alias)) : saved.includes(key) || key.includes(saved)),
    );
    if (isSaved) return [];

    const extraKm = round1(Math.max(0, place.km * ROAD_FACTOR - nearestRoadKm) * 2);
    return [
      {
        name: label,
        note: `${round1(place.km)} كم من موقعك`,
        extraKm,
        extraMinutes: Math.round((extraKm / CITY_KMH) * MINUTES_PER_HOUR),
      },
    ];
  });
}
