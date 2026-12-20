import { DEFAULT_AREA, DEFAULT_CENTER, distanceMeters, formatCategory, formatCountry, safeWebUrl, type Place, type Position } from "./places";
import { consumeRateLimit, getCache, setCache } from "./rate-limit";

const headers = { "User-Agent": "Nearby/1.0 (+https://nearby.wilk-6dc.workers.dev)", Accept: "application/json" };
const GEOCODE_CACHE_TTL_MS = 30 * 86_400_000;
const OVERPASS_CACHE_TTL_MS = 6 * 3_600_000;
type SearchHit = {
  osm_id: number;
  osm_type: string;
  lat: string;
  lon: string;
  category: string;
  type: string;
  name: string;
  address?: { house_number?: string; road?: string; city?: string; country?: string; country_code?: string };
  extratags?: Record<string, string>;
};

const lookups = new Map<string, { hits: SearchHit[]; expires: number }>();

const OSM_SOCIAL_TAGS: [string[], string, string][] = [
  [["contact:facebook", "facebook"], "Facebook", "https://www.facebook.com/"],
  [["contact:instagram", "instagram"], "Instagram", "https://www.instagram.com/"],
  [["contact:twitter", "twitter", "contact:x"], "X", "https://x.com/"],
  [["contact:tiktok", "tiktok"], "TikTok", "https://www.tiktok.com/@"],
  [["contact:linkedin", "linkedin"], "LinkedIn", "https://www.linkedin.com/company/"],
  [["contact:youtube", "youtube"], "YouTube", "https://www.youtube.com/"],
  [["contact:zalo", "zalo"], "Zalo", "https://zalo.me/"],
];

function osmSocials(tags: Record<string, string | undefined>): { platform: string; url: string }[] {
  const found: { platform: string; url: string }[] = [];
  for (const [keys, platform, base] of OSM_SOCIAL_TAGS) {
    const raw = keys.map((key) => tags[key]?.trim()).find(Boolean);
    if (!raw) continue;
    const candidate = /^https?:\/\//i.test(raw)
      ? raw
      : raw.includes(".")
        ? `https://${raw}`
        : /^[A-Za-z0-9._-]+$/.test(raw.replace(/^@/, ""))
          ? `${base}${raw.replace(/^@/, "")}`
          : "";
    const url = candidate ? safeWebUrl(candidate) : null;
    if (url && !found.some((item) => item.url === url)) found.push({ platform, url });
  }
  return found;
}

export function isPosition(point: { lat?: unknown; lng?: unknown }): point is Position {
  return typeof point.lat === "number" && Math.abs(point.lat) <= 90 &&
    typeof point.lng === "number" && Math.abs(point.lng) <= 180;
}

async function lookup(params: Record<string, string>): Promise<SearchHit[]> {
  const key = new URLSearchParams({ ...params, format: "jsonv2" }).toString();
  const cached = lookups.get(key);
  if (cached && cached.expires > Date.now()) return cached.hits;
  const persistent = await getCache<SearchHit[]>(`nom:${key}`);
  if (persistent) return persistent;

  // Nominatim permits one request per second across the app.
  const gate = await consumeRateLimit({ bucket: "nominatim", key: "global", limit: 1, windowMs: 1100 });
  if (!gate.allowed) throw new Error("Busy");
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${key}`, {
    headers, signal: AbortSignal.timeout(10000), cache: "no-store",
  });
  if (!response.ok) throw new Error("Geocoder unavailable");
  const hits = await response.json();
  if (!Array.isArray(hits)) throw new Error("Invalid geocoder response");
  if (lookups.size >= 100) lookups.delete(lookups.keys().next().value!);
  lookups.set(key, { hits, expires: Date.now() + 3_600_000 });
  await setCache(`nom:${key}`, hits, GEOCODE_CACHE_TTL_MS);
  return hits;
}

export async function findArea(area: string): Promise<Position | null> {
  if (area === DEFAULT_AREA) return DEFAULT_CENTER;
  const [match] = await lookup({ q: area, limit: "1" });
  if (!match) return null;
  const center = { lat: Number(match.lat), lng: Number(match.lon) };
  if (!isPosition(center)) throw new Error("Invalid geocoder response");
  return center;
}

type Element = {
  id: number;
  type: string;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string | undefined>;
};

export function openPlace(item: Element): Place | null {
  const tags = item?.tags;
  const location = item?.center ?? item;
  const point = { lat: location?.lat, lng: location?.lon };
  if (typeof tags?.name !== "string" || !tags.name.trim() || !Number.isSafeInteger(item.id) || !isPosition(point)) return null;
  if (!["node", "way", "relation"].includes(item.type)) return null;
  const street = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
  const address = [street, tags["addr:suburb"] || tags["addr:district"], tags["addr:city"]].filter(Boolean).join(", ");
  const website = tags.website || tags["contact:website"] || tags.url;
  const email = tags.email || tags["contact:email"];
  const phone = tags.phone || tags["contact:phone"] || tags.mobile || tags["contact:mobile"];
  const country = formatCountry(tags["addr:country"]);
  const socials = osmSocials(tags);
  const type = tags.shop || tags.amenity || tags.craft || tags.office;
  return {
    ...point,
    id: `osm-${item.type}-${item.id}`,
    name: tags.name,
    address: tags["addr:full"] || address || "Address not provided",
    category: type && type !== "yes" ? formatCategory([type]) : "Local business",
    chainTagged: Boolean(tags["brand:wikidata"] || tags["brand:wikipedia"] || tags["network:wikidata"]),
    website: typeof website === "string" ? safeWebUrl(website.includes(":") ? website : `https://${website}`) : null,
    phone: typeof phone === "string" ? phone.split(";")[0].trim() : null,
    email: email && /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(email) ? email : null,
    ...(country ? { country } : {}),
    ...(socials.length ? { socials } : {}),
    mapsUrl: `https://www.openstreetmap.org/${item.type}/${item.id}`,
    hours: tags.opening_hours ? [tags.opening_hours] : [],
    openNow: null, rating: null, reviewCount: null, photoName: null,
  };
}

// The public Overpass mirrors use separate continent extracts.
function region({ lat, lng }: Position) {
  if (lng < -30) {
    if (lat > 17 || lng < -92) return "-na";
    if (lat > 7 && lng < -77) return "-ca";
    return "-sa";
  }
  if (lat < -10 && lng > 110) return "-oc";
  if (lat >= 36 && lng < 40) return "";
  if (lng < 35 || (lat < 12 && lng < 52)) return "-af";
  return "-as";
}

async function fetchBusinesses(center: Position, radius: number) {
  const latKey = center.lat.toFixed(3);
  const lngKey = center.lng.toFixed(3);
  const cacheKey = `ovp:${radius}:${latKey}:${lngKey}`;
  const cached = await getCache<Place[]>(cacheKey);
  if (cached) return cached.filter((place) => distanceMeters(center, place) <= radius);

  const around = `(around:${radius},${latKey},${lngKey})`;
  const query = `[out:json][timeout:12];(
    nw${around}[name][shop][shop!~"^(no|vacant|closed)$"];
    nw${around}[name][amenity~"^(restaurant|cafe|fast_food|bar|pub|ice_cream|dentist|clinic|pharmacy|veterinary|car_rental|car_wash)$"];
    nw${around}[name][craft];
    nw${around}[name][office~"^(company|architect|lawyer|accountant|estate_agent|insurance|travel_agent)$"];
  );out center 300;`;
  const url = `https://ovp.dresel.systems/api${region(center)}/interpreter?data=${encodeURIComponent(query)}`;
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(12000), cache: "no-store" });
  if (!response.ok) throw new Error("Business search unavailable");
  const data = await response.json();
  if (!Array.isArray(data.elements) || data.remark) throw new Error("Incomplete business search");
  const places: Place[] = data.elements.map(openPlace).filter(Boolean);
  const filtered = places.filter((place) => distanceMeters(center, place) <= radius);
  if (filtered.length) await setCache(cacheKey, filtered, OVERPASS_CACHE_TTL_MS);
  return filtered;
}

// When the regional mirror is busy, use a single bounded name or category search.
async function limitedSearch(center: Position, category: unknown, query: string, radius: number) {
  const { lat, lng } = center;
  const span = 0.009 * (radius / 1000);
  const dx = span / Math.max(0.01, Math.cos(lat * Math.PI / 180));
  const viewbox = [lng - dx, lat + span, lng + dx, lat - span].map((v) => v.toFixed(4)).join(",");
  const kinds = new Map([["coffee", "cafe"], ["beauty", "hairdresser"], ["bakery", "bakery"]]);
  const kind = kinds.get(typeof category === "string" ? category : "") ?? "restaurant";
  const hits = await lookup({
    q: query || `[${kind}]`, viewbox, bounded: "1", limit: "40", extratags: "1", addressdetails: "1",
  });
  const places = hits.flatMap((hit) => {
    if (!["shop", "amenity", "office", "craft"].includes(hit.category)) return [];
    const place = openPlace({
      type: hit.osm_type, id: hit.osm_id, lat: Number(hit.lat), lon: Number(hit.lon),
      tags: {
        ...hit.extratags, name: hit.name, [hit.category]: hit.type,
        "addr:housenumber": hit.address?.house_number,
        "addr:street": hit.address?.road, "addr:city": hit.address?.city,
        "addr:country": hit.address?.country || hit.address?.country_code,
      },
    });
    return place && distanceMeters(center, place) <= radius ? [place] : [];
  });
  const label = query ? `“${query}”` : `${kind} listings`;
  return { places, notice: `Limited results for ${label}. Choose another category or search again for the full area.` };
}

export async function nearbyBusinesses(center: Position, category: unknown, query: string, radius = 1000) {
  try {
    const places = await fetchBusinesses(center, radius);
    if (places.length) return { places, notice: null };
  } catch {
    // A busy instance can return an HTML error with a 200 status.
  }
  return limitedSearch(center, category, query, radius);
}
