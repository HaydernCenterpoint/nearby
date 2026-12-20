import { safeWebUrl, type Place } from "./places";

const text = (value: unknown, max: number) => typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "";

export function normalizePlace(raw: unknown): Place | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const body = raw as Record<string, unknown>;
  const name = text(body.name, 120);
  const category = text(body.category, 60);
  const address = text(body.address, 220);
  const lat = body.lat;
  const lng = body.lng;
  if (name.length < 2 || !category || typeof lat !== "number" || typeof lng !== "number" || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  const website = body.website ? safeWebUrl(String(body.website)) : null;
  return {
    id: text(body.id, 160) || `preview-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60)}`,
    name, category, address: address || "Address not provided", lat, lng, rating: null, reviewCount: null, website,
    phone: text(body.phone, 40) || null, email: null,
    ...(text(body.country, 60) ? { country: text(body.country, 60) } : {}),
    ...(Array.isArray(body.socials) ? {
      socials: body.socials.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const record = item as Record<string, unknown>;
        const platform = text(record.platform, 30);
        const url = safeWebUrl(record.url);
        return platform && url ? [{ platform, url }] : [];
      }).slice(0, 10),
    } : {}),
    mapsUrl: safeWebUrl(body.mapsUrl) || `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
    hours: Array.isArray(body.hours) ? body.hours.filter((item): item is string => typeof item === "string").slice(0, 14) : [],
    openNow: null, photoName: null, source: body.source === "community" ? "community" : undefined,
  };
}
