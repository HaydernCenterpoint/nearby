import { NextResponse } from "next/server";
import { findArea, isPosition, nearbyBusinesses } from "@/lib/open-places";
import { placeResultToPlace, searchRadius, type PlaceSearchResult } from "@/lib/places";

const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
  "places.types",
  "places.rating",
  "places.userRatingCount",
  "places.websiteUri",
  "places.nationalPhoneNumber",
  "places.internationalPhoneNumber",
  "places.googleMapsUri",
  "places.regularOpeningHours",
  "places.photos",
].join(",");

const NEARBY_TYPES = [
  "cafe",
  "restaurant",
  "bakery",
  "beauty_salon",
  "barber_shop",
  "book_store",
  "clothing_store",
  "florist",
  "furniture_store",
  "hardware_store",
  "pet_store",
  "shoe_store",
];

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

const requestsByClient = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(client: string) {
  const now = Date.now();
  if (requestsByClient.size > 5000) {
    for (const [key, entry] of requestsByClient) if (entry.resetAt <= now) requestsByClient.delete(key);
  }
  const entry = requestsByClient.get(client);
  if (!entry || entry.resetAt <= now) {
    requestsByClient.set(client, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 30;
}

export async function POST(request: Request) {
  const apiKey = process.env.GOOGLE_MAPS_SERVER_API_KEY;
  const client = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  if (isRateLimited(client)) return errorResponse("Too many searches in a short time. Wait a minute and try again.", 429);

  let body: { provider?: unknown; area?: unknown; category?: unknown; query?: unknown; lat?: unknown; lng?: unknown; radius?: unknown };
  try {
    body = await request.json();
  } catch {
    return errorResponse("Invalid request.", 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) return errorResponse("Invalid request.", 400);
  const center = isPosition(body) ? { lat: body.lat, lng: body.lng } : null;
  const query = typeof body.query === "string" ? body.query.trim().slice(0, 100) : "";
  if (!center && ("lat" in body || "lng" in body)) return errorResponse("Invalid location.", 400);

  if (body.provider === "osm") {
    const area = typeof body.area === "string" ? body.area.trim() : "";
    if (!center && (!area || area.length > 100)) return errorResponse("Enter a city or neighborhood.", 400);
    try {
      const origin = center ?? await findArea(area);
      if (!origin) return errorResponse("We couldn’t find that area. Try adding a city or country.", 404);
      const result = await nearbyBusinesses(origin, body.category, query, searchRadius(body.radius, 1000));
      return NextResponse.json({ ...result, center: origin }, { headers: { "Cache-Control": "no-store" } });
    } catch {
      return errorResponse("OpenStreetMap search is busy. Try again in a moment.", 503);
    }
  }

  if (!apiKey) return errorResponse("Place search is not configured. Add GOOGLE_MAPS_SERVER_API_KEY on the server.", 503);
  const nearbyMode = Boolean(center && !query);
  if (!query && !nearbyMode) return errorResponse("Enter what you want to find.", 400);

  const circle = nearbyMode
    ? { center: { latitude: body.lat, longitude: body.lng }, radius: searchRadius(body.radius, 5000) }
    : { center: { latitude: body.lat, longitude: body.lng }, radius: searchRadius(body.radius, 12000) };
  const payload: Record<string, unknown> = nearbyMode
    ? { includedTypes: NEARBY_TYPES, maxResultCount: 20, rankPreference: "POPULARITY", locationRestriction: { circle }, languageCode: "en" }
    : { textQuery: query, pageSize: 20, languageCode: "en", ...(center ? { locationBias: { circle } } : {}) };

  let response: Response;
  try {
    response = await fetch(`https://places.googleapis.com/v1/places:${nearbyMode ? "searchNearby" : "searchText"}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": FIELD_MASK,
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  } catch {
    return errorResponse("Google Places could not be reached. Check your connection and try again.", 502);
  }

  if (!response.ok) {
    console.error("Places API request failed", response.status);
    return errorResponse(response.status === 429 ? "Google Places is busy right now. Try again shortly." : response.status === 401 || response.status === 403 ? "Google rejected the Maps API key. Check its restrictions and that Places API (New) is enabled." : "Google Places could not complete this search.", response.status === 429 ? 429 : 502);
  }

  const data = await response.json();
  const places = (Array.isArray(data.places) ? data.places : [])
    .map((item: Parameters<typeof placeResultToPlace>[0]) => placeResultToPlace(item))
    .filter(Boolean);
  const result: PlaceSearchResult = {
    places,
    center,
    notice: places.length ? null : "No businesses matched that search. Try a broader term or another area.",
  };
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
