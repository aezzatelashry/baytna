/**
 * places: finds the family's grocery chains around a point, with the straight-line distance to each.
 * Uses Photon (komoot), a free OpenStreetMap search with no key or billing account.
 * A generic "supermarket" search asks for each of the seven chains by name, because Photon
 * searches names, not categories.
 *
 * Deploy: supabase functions deploy places
 */
import { json, serve, signedInClient, withinDailyLimit } from '../_shared/http.ts';

const PHOTON_URL = 'https://photon.komoot.io/api/';
const USER_AGENT = 'baytna-family-app/1.0 (private family shopping list)';
const RESULTS_PER_QUERY = 10;
const MAX_RESULTS = 15;
const MIN_RADIUS_KM = 1;
const MAX_RADIUS_KM = 25;
const MIN_QUERY = 2;
const MAX_QUERY = 60;
const KM_PER_DEGREE_LAT = 111.32;
const EARTH_RADIUS_KM = 6371;
const REQUEST_TIMEOUT_MS = 15_000;

/** What to ask Photon for, and the spellings a real branch's name must contain (lower case). */
interface Chain {
  readonly query: string;
  readonly aliases: readonly string[];
}

const CHAINS: readonly Chain[] = [
  { query: 'بنده', aliases: ['بنده', 'panda'] },
  { query: 'العثيم', aliases: ['العثيم', 'othaim'] },
  { query: 'Carrefour', aliases: ['carrefour', 'كارفور'] },
  { query: 'Lulu', aliases: ['lulu', 'لولو'] },
  { query: 'التميمي', aliases: ['التميمي', 'tamimi'] },
  { query: 'Danube', aliases: ['danube', 'الدانوب'] },
  { query: 'أسواق المزرعة', aliases: ['المزرعة', 'farm'] },
];

const GENERIC_SHOP_QUERIES = new Set(['سوبر ماركت', 'سوبرماركت', 'supermarket']);

interface Point {
  readonly lat: number;
  readonly lng: number;
}

interface Input {
  readonly origin: Point;
  readonly radiusKm: number;
  readonly query: string;
}

interface FoundPlace {
  readonly placeId: string;
  readonly name: string;
  readonly lat: number;
  readonly lng: number;
  readonly openNow: null;
  readonly km: number;
  readonly minutes: null;
}

function isPoint(value: unknown): value is Point {
  if (typeof value !== 'object' || value === null) return false;
  const { lat, lng } = value as Record<string, unknown>;
  return typeof lat === 'number' && typeof lng === 'number' && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}

function readInput(body: unknown): Input | null {
  if (typeof body !== 'object' || body === null) return null;
  const { origin, radiusKm, query } = body as Record<string, unknown>;
  if (!isPoint(origin)) return null;
  if (typeof radiusKm !== 'number' || radiusKm < MIN_RADIUS_KM || radiusKm > MAX_RADIUS_KM) return null;
  if (typeof query !== 'string' || query.trim().length < MIN_QUERY || query.length > MAX_QUERY) return null;
  return { origin, radiusKm, query: query.trim() };
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Great-circle distance in km, rounded to 100 m. */
function distanceKm(from: Point, to: Point): number {
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a)) * 10) / 10;
}

/** A square box around the origin in Photon's order: minLon,minLat,maxLon,maxLat. */
function boundingBox(origin: Point, radiusKm: number): string {
  const dLat = radiusKm / KM_PER_DEGREE_LAT;
  const dLng = radiusKm / (KM_PER_DEGREE_LAT * Math.cos(toRadians(origin.lat)));
  return [origin.lng - dLng, origin.lat - dLat, origin.lng + dLng, origin.lat + dLat].join(',');
}

/** One GeoJSON feature from Photon: properties hold the name and OSM id, geometry the [lng, lat]. */
function toPlace(feature: Record<string, any>, origin: Point): FoundPlace | null {
  const coordinates = feature.geometry?.coordinates;
  const properties = feature.properties ?? {};
  const lng = Array.isArray(coordinates) ? Number(coordinates[0]) : Number.NaN;
  const lat = Array.isArray(coordinates) ? Number(coordinates[1]) : Number.NaN;
  const osmId = properties.osm_id;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (typeof osmId !== 'number' && typeof osmId !== 'string')) return null;
  const name = typeof properties.name === 'string' ? properties.name.trim() : '';
  if (name === '') return null;
  return {
    placeId: `osm:${properties.osm_type ?? 'x'}:${osmId}`,
    name,
    lat,
    lng,
    openNow: null,
    km: distanceKm(origin, { lat, lng }),
    minutes: null,
  };
}

/** Words that may come before a chain's own name ("أسواق العثيم") and still be that chain. */
const NAME_PREFIXES = new Set(['أسواق', 'اسواق', 'اصواق', 'هايبر', 'markets', 'market', 'hyper', 'supermarket']);

/**
 * Photon matches loosely: "التميمي" also finds a street, a mosque and a person, and "العثيم" finds
 * "العثيمين". A branch's name starts with the chain's own word, optionally after "أسواق".
 */
function isChainBranch(name: string, aliases: readonly string[]): boolean {
  const words = name.toLowerCase().split(/\s+/).filter((word) => word !== '');
  const index = words.findIndex((word) => aliases.includes(word));
  return index >= 0 && words.slice(0, index).every((word) => NAME_PREFIXES.has(word));
}

/** One Photon search. A failed or empty one gives nothing, so one slow lookup cannot sink the rest. */
async function photon(query: string, input: Input, aliases: readonly string[] | null): Promise<FoundPlace[]> {
  const params = new URLSearchParams({
    q: query,
    limit: String(RESULTS_PER_QUERY),
    bbox: boundingBox(input.origin, input.radiusKm),
    lat: String(input.origin.lat),
    lon: String(input.origin.lng),
  });
  const response = await fetch(`${PHOTON_URL}?${params}`, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`photon ${response.status}`);
  const collection = (await response.json()) as { features?: unknown };
  const features = Array.isArray(collection.features) ? collection.features : [];
  return features.flatMap((feature): FoundPlace[] => {
    const place = typeof feature === 'object' && feature !== null ? toPlace(feature as Record<string, any>, input.origin) : null;
    if (!place) return [];
    return aliases === null || isChainBranch(place.name, aliases) ? [place] : [];
  });
}

const RETRY_PAUSE_MS = 400;

async function attempt(job: () => Promise<FoundPlace[]>): Promise<PromiseSettledResult<FoundPlace[]>> {
  const first = await Promise.allSettled([job()]);
  if (first[0].status === 'fulfilled') return first[0];
  await new Promise((resolve) => setTimeout(resolve, RETRY_PAUSE_MS));
  return (await Promise.allSettled([job()]))[0];
}

async function searchPlaces(input: Input): Promise<FoundPlace[]> {
  const isGeneric = GENERIC_SHOP_QUERIES.has(input.query.toLowerCase());
  const jobs: (() => Promise<FoundPlace[]>)[] = isGeneric
    ? CHAINS.map((chain) => () => photon(chain.query, input, chain.aliases))
    : [() => photon(input.query, input, null)];
  // One after another: Photon turns away bursts of parallel requests, so each gets one retry.
  const settled: PromiseSettledResult<FoundPlace[]>[] = [];
  for (const job of jobs) settled.push(await attempt(job));
  const failures = settled.filter((each) => each.status === 'rejected');
  // Only when every lookup failed is it an error; one chain being unreachable is not.
  if (failures.length === settled.length) throw new Error(String((failures[0] as PromiseRejectedResult).reason));

  const byId = new Map<string, FoundPlace>();
  for (const each of settled) {
    if (each.status !== 'fulfilled') continue;
    for (const place of each.value) if (place.km <= input.radiusKm) byId.set(place.placeId, place);
  }
  return [...byId.values()].sort((a, b) => a.km - b.km).slice(0, MAX_RESULTS);
}

async function handle(request: Request): Promise<Response> {
  const supabase = await signedInClient(request);
  if (!supabase) return json({ error: 'unauthorized' }, 401);

  const input = readInput(await request.json().catch(() => null));
  if (!input) return json({ error: 'invalid_place_query' }, 400);

  // The caller's position is used for this request only; it is never written anywhere.
  if (!(await withinDailyLimit(supabase))) return json({ error: 'daily_limit' }, 429);

  return json({ places: await searchPlaces(input) });
}

serve('places', handle);
