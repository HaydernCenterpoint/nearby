export const CATEGORIES = [
  { label: "All places", query: "", icon: "all" },
  { label: "Coffee", query: "coffee shop", icon: "coffee" },
  { label: "Food", query: "restaurant", icon: "food" },
  { label: "Bakeries", query: "bakery", icon: "bakery" },
  { label: "Beauty", query: "beauty salon", icon: "beauty" },
] as const;

export type PlaceCategory = (typeof CATEGORIES)[number]["icon"];
export type Position = { lat: number; lng: number };
export const DEFAULT_CENTER = { lat: 16.067, lng: 108.221 };
export const DEFAULT_AREA = "Đà Nẵng, Vietnam";

export type Place = {
  id: string;
  source?: "community";
  name: string;
  category: string;
  address: string;
  lat: number;
  lng: number;
  rating: number | null;
  reviewCount: number | null;
  website: string | null;
  phone: string | null;
  email?: string | null;
  socials?: { platform: string; url: string }[];
  chainTagged?: boolean;
  mapsUrl: string;
  hours: string[];
  openNow: boolean | null;
  photoName: string | null;
};

export type PlaceSearchResult = {
  places: Place[];
  center: Position | null;
  notice: string | null;
};

export const RADII = [1000, 3000, 5000, 10000] as const;

export function searchRadius(value: unknown, fallback: number) {
  return typeof value === "number" && (RADII as readonly number[]).includes(value) ? value : fallback;
}

export function networkCenter(cf: { latitude?: unknown; longitude?: unknown } | undefined): Position | null {
  const lat = Number(cf?.latitude);
  const lng = Number(cf?.longitude);
  if (!cf || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) return null;
  return { lat, lng };
}

export function distanceMeters(a: Position, b: Position) {
  const radians = Math.PI / 180;
  const dLat = (a.lat - b.lat) * radians;
  const dLng = (a.lng - b.lng) * radians;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * radians) * Math.cos(b.lat * radians) * Math.sin(dLng / 2) ** 2;
  return Math.round(12_742_000 * Math.asin(Math.min(1, Math.sqrt(h))));
}

export function compareLocalPlaces(a: Place, b: Place, center: Position) {
  const chainOrder = Number(Boolean(a.chainTagged)) - Number(Boolean(b.chainTagged));
  return chainOrder || distanceMeters(a, center) - distanceMeters(b, center);
}

export type BusinessRecommendation = {
  rank: number;
  score: number;
  distanceMeters: number;
  reasons: string[];
  nextAction: string;
  business: Place;
};

export function recommendPlaces(places: Place[], center: Position, limit = 5): BusinessRecommendation[] {
  const capped = Math.min(15, Math.max(1, Math.floor(Number.isFinite(limit) ? limit : 5)));
  return places
    .map((business) => {
      const distance = distanceMeters(center, business);
      const reasons: string[] = [];
      let score = 0;
      if (!business.website) { score += 4; reasons.push("No website listed"); }
      if (!business.chainTagged) { score += 3; reasons.push("Independent local business"); }
      if (business.email) { score += 2; reasons.push("Direct email listed"); }
      if (business.phone) { score += 1; reasons.push("Phone number listed"); }
      if (business.socials && business.socials.length > 0) { score += 1; reasons.push("Social profile listed"); }
      if (business.hours.length > 0) { score += 1; reasons.push("Hours listed"); }
      if (distance <= 1000) { score += 1; reasons.push("Within 1 km"); }
      const nextAction = !business.website
        ? (business.email ? "Confirm they have no site, then pitch a simple one-page site by email." : "Confirm they have no site, then call or message to offer a simple preview.")
        : "Review the existing website on mobile and suggest one specific customer improvement.";
      return { score, distanceMeters: distance, reasons, nextAction, business };
    })
    .sort((a, b) => (b.score - a.score) || (a.distanceMeters - b.distanceMeters))
    .slice(0, capped)
    .map((item, idx) => ({ rank: idx + 1, ...item }));
}

const germanNames: Record<string, string> = {
  Cafe: "Café", Sewing: "Schneiderei", Bakery: "Bäckerei", Beauty: "Kosmetikstudio",
  Books: "Buchhandlung", Gift: "Geschenkeladen", Convenience: "Minimarkt", Clothes: "Modegeschäft",
  Hairdresser: "Friseursalon", Pharmacy: "Apotheke", Dentist: "Zahnarztpraxis",
  "Local business": "Lokaler Betrieb", "Coffee Shop": "Café", "Beauty Salon": "Kosmetikstudio",
};

export function categoryName(category: string, german: boolean) {
  return german && Object.hasOwn(germanNames, category) ? germanNames[category] : category;
}

export function businessType(category: string): PlaceCategory {
  if (/cafe|coffee|tea house/i.test(category)) return "coffee";
  if (/restaurant|fast food|bar$|pub|ice cream|food/i.test(category)) return "food";
  if (/bakery|pastry|confectionery/i.test(category)) return "bakery";
  if (/beauty|salon|hair|barber|nail|massage|spa\b/i.test(category)) return "beauty";
  return "all";
}

export function placePhotoUrl(photoName: string, apiKey: string) {
  return `https://places.googleapis.com/v1/${photoName}/media?maxHeightPx=640&maxWidthPx=960&key=${encodeURIComponent(apiKey)}`;
}

export function formatCategory(types: string[] | undefined) {
  const type = types?.find((item) => !["point_of_interest", "establishment", "food", "store"].includes(item)) ?? types?.[0];
  if (!type) return "Local business";
  return type.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase()).replace(/\bAnd\b/g, "and");
}

type RawPlace = {
  id?: unknown;
  displayName?: { text?: unknown };
  formattedAddress?: unknown;
  shortFormattedAddress?: unknown;
  types?: string[];
  location?: { latitude?: unknown; longitude?: unknown };
  rating?: unknown;
  userRatingCount?: unknown;
  websiteUri?: string | null;
  nationalPhoneNumber?: string | null;
  internationalPhoneNumber?: string | null;
  googleMapsUri?: string | null;
  regularOpeningHours?: { weekdayDescriptions?: string[]; openNow?: boolean };
  photos?: { name?: string }[];
};

export function safeWebUrl(value: unknown) {
  try {
    const url = new URL(typeof value === "string" ? value : "");
    if (url.username || url.password) return null;
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function placeResultToPlace(place: RawPlace): Place | null {
  const lat = place.location?.latitude;
  const lng = place.location?.longitude;
  const title = place.displayName?.text;
  if (typeof place.id !== "string" || typeof title !== "string" || typeof lat !== "number" || typeof lng !== "number") return null;
  return {
    id: place.id,
    name: title,
    category: formatCategory(Array.isArray(place.types) ? place.types : undefined),
    address: typeof place.formattedAddress === "string" ? place.formattedAddress : typeof place.shortFormattedAddress === "string" ? place.shortFormattedAddress : "Address not provided",
    lat,
    lng,
    rating: typeof place.rating === "number" ? place.rating : null,
    reviewCount: typeof place.userRatingCount === "number" ? place.userRatingCount : null,
    website: safeWebUrl(place.websiteUri),
    phone: place.nationalPhoneNumber || place.internationalPhoneNumber || null,
    mapsUrl: safeWebUrl(place.googleMapsUri) || `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(place.id)}`,
    hours: Array.isArray(place.regularOpeningHours?.weekdayDescriptions) ? place.regularOpeningHours.weekdayDescriptions : [],
    openNow: typeof place.regularOpeningHours?.openNow === "boolean" ? place.regularOpeningHours.openNow : null,
    photoName: typeof place.photos?.[0]?.name === "string" ? place.photos[0].name : null,
  };
}
