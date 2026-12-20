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
  country?: string | null;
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

const IGNORED_EMAIL_DOMAINS = /(?:example.(?:com|org|net)|test.(?:com|local)|sentry.io|wixpress.com)$/i;

const CALLING_CODES: [string, string][] = [
  ["+380", "Ukraine"], ["+351", "Portugal"], ["+353", "Ireland"],
  ["+44", "United Kingdom"], ["+33", "France"], ["+49", "Germany"], ["+34", "Spain"],
  ["+84", "Vietnam"], ["+91", "India"], ["+66", "Thailand"], ["+81", "Japan"],
  ["+82", "South Korea"], ["+61", "Australia"], ["+64", "New Zealand"], ["+65", "Singapore"],
  ["+60", "Malaysia"], ["+62", "Indonesia"], ["+63", "Philippines"], ["+39", "Italy"],
  ["+31", "Netherlands"], ["+32", "Belgium"], ["+41", "Switzerland"], ["+43", "Austria"],
  ["+46", "Sweden"], ["+47", "Norway"], ["+48", "Poland"], ["+1", "United States / Canada"],
];

const ADDRESS_COUNTRIES = [
  ["vietnam", "Vietnam"], ["việt nam", "Vietnam"], ["united kingdom", "United Kingdom"],
  ["england", "United Kingdom"], ["scotland", "United Kingdom"], ["germany", "Germany"],
  ["deutschland", "Germany"], ["france", "France"], ["spain", "Spain"], ["españa", "Spain"],
  ["ukraine", "Ukraine"], ["україна", "Ukraine"], ["india", "India"], ["thailand", "Thailand"],
  ["united states", "United States"], ["canada", "Canada"], ["japan", "Japan"], ["australia", "Australia"],
] as const;

export function formatCountry(raw: string | null | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  if (/^[A-Za-z]{2}$/.test(value)) {
    try {
      const label = new Intl.DisplayNames(["en"], { type: "region" }).of(value.toUpperCase());
      if (label && label !== value.toUpperCase()) return label;
    } catch {
      return value.toUpperCase();
    }
  }
  return value.slice(0, 60);
}

export function isValidEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const value = email.trim().toLowerCase();
  if (value.length < 6 || value.length > 160) return false;
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(value)) return false;
  return !IGNORED_EMAIL_DOMAINS.test(value.split("@")[1] ?? "");
}

export function isValidPhone(phone: string | null | undefined): boolean {
  if (!phone) return false;
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

export function inferCountry(place: Pick<Place, "country" | "phone" | "address">): string | null {
  const explicit = formatCountry(place.country);
  if (explicit) return explicit;
  const compactPhone = place.phone?.replace(/[\s()-]/g, "") ?? "";
  if (compactPhone.startsWith("+")) {
    const match = CALLING_CODES.find(([prefix]) => compactPhone.startsWith(prefix));
    if (match) return match[1];
  }
  const addr = place.address.toLowerCase();
  for (const [needle, label] of ADDRESS_COUNTRIES) {
    if (addr.includes(needle)) return label;
  }
  return null;
}

export type BusinessVerification = {
  hasWebsite: boolean;
  websiteHost: string | null;
  emailValid: boolean;
  phoneValid: boolean;
  country: string | null;
  socialsCount: number;
  hasHours: boolean;
  hasAddress: boolean;
  readiness: "ready" | "partial" | "limited";
  missing: string[];
};

export function verifyBusiness(place: Pick<Place, "website" | "email" | "phone" | "country" | "socials" | "hours" | "address">): BusinessVerification {
  let websiteHost: string | null = null;
  if (place.website) {
    try { websiteHost = new URL(place.website).hostname.replace(/^www\./i, ""); } catch { websiteHost = null; }
  }
  const hasWebsite = Boolean(place.website && websiteHost);
  const emailValid = isValidEmail(place.email);
  const phoneValid = isValidPhone(place.phone);
  const country = inferCountry(place);
  const socialsCount = place.socials?.length ?? 0;
  const hasHours = place.hours.length > 0;
  const hasAddress = Boolean(place.address && place.address !== "Address not provided");
  const missing = [
    !hasWebsite ? "website" : null,
    !emailValid ? "email" : null,
    !phoneValid ? "phone" : null,
    !country ? "country" : null,
    !hasHours ? "hours" : null,
    !hasAddress ? "address" : null,
  ].filter((item): item is string => item !== null);
  const readiness = (emailValid || phoneValid) && hasAddress
    ? "ready"
    : (emailValid || phoneValid || socialsCount > 0)
      ? "partial"
      : "limited";
  return { hasWebsite, websiteHost, emailValid, phoneValid, country, socialsCount, hasHours, hasAddress, readiness, missing };
}

export type BusinessRecommendation = {
  rank: number;
  score: number;
  distanceMeters: number;
  reasons: string[];
  nextAction: string;
  verification: BusinessVerification;
  business: Place;
};

export function recommendPlaces(places: Place[], center: Position, limit = 5): BusinessRecommendation[] {
  const capped = Math.min(15, Math.max(1, Math.floor(Number.isFinite(limit) ? limit : 5)));
  return places
    .map((business) => {
      const distance = distanceMeters(center, business);
      const verification = verifyBusiness(business);
      const reasons: string[] = [];
      let score = 0;
      if (!verification.hasWebsite) { score += 4; reasons.push("No website listed"); }
      if (!business.chainTagged) { score += 3; reasons.push("Independent local business"); }
      if (verification.emailValid) { score += 2; reasons.push("Valid email listed"); }
      if (verification.phoneValid) { score += 1; reasons.push("Valid phone listed"); }
      if (verification.socialsCount > 0) { score += 1; reasons.push("Social profile listed"); }
      if (verification.hasHours) { score += 1; reasons.push("Hours listed"); }
      if (distance <= 1000) { score += 1; reasons.push("Within 1 km"); }
      const nextAction = !verification.hasWebsite
        ? (verification.emailValid ? "Confirm they have no site, then pitch a simple one-page site by email." : "Confirm they have no site, then call or message to offer a simple preview.")
        : "Review the existing website on mobile and suggest one specific customer improvement.";
      return { score, distanceMeters: distance, reasons, nextAction, verification, business };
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
