import assert from "node:assert/strict";
import { compareLocalPlaces, placeResultToPlace, recommendPlaces, verifyBusiness } from "../src/lib/places";
import { openPlace } from "../src/lib/open-places";
import { initialDraft, ownerMessage, projectBrief } from "../src/lib/proposal";
import { POST } from "../src/app/api/places/search/route";

function jsonRequest(body: unknown, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/places/search", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": "check-places", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

async function main() {
  process.env.DATABASE_PATH = ":memory:";
  process.env.NEARBY_DISABLE_CACHE = "1";
  const normalized = placeResultToPlace({
    id: "place-1",
    displayName: { text: "Corner Cafe" },
    formattedAddress: "1 Main Street",
    types: ["point_of_interest", "coffee_shop"],
    location: { latitude: 16.05, longitude: 108.2 },
    rating: 4.6,
    userRatingCount: 120,
    websiteUri: "https://corner.example/menu",
    nationalPhoneNumber: "0236 123 456",
    googleMapsUri: "https://maps.google.com/?cid=123",
    regularOpeningHours: { weekdayDescriptions: ["Monday: 7:00 AM – 6:00 PM"], openNow: true },
    photos: [{ name: "places/place-1/photos/photo-1" }],
  });
  assert.ok(normalized);
  assert.equal(normalized.name, "Corner Cafe");
  assert.equal(normalized.category, "Coffee Shop");
  assert.equal(normalized.rating, 4.6);
  assert.equal(normalized.openNow, true);
  assert.equal(normalized.photoName, "places/place-1/photos/photo-1");
  assert.equal(normalized.hours[0], "Monday: 7:00 AM – 6:00 PM");

  const unsafe = placeResultToPlace({ id: "place-2", displayName: { text: "Shop" }, location: { latitude: 1, longitude: 2 }, websiteUri: "javascript:alert(1)" });
  assert.ok(unsafe);
  assert.equal(unsafe.website, null);
  assert.equal(placeResultToPlace({ id: "broken" }), null);

  const previousKey = process.env.GOOGLE_MAPS_SERVER_API_KEY;
  delete process.env.GOOGLE_MAPS_SERVER_API_KEY;
  assert.equal((await POST(jsonRequest({ query: "coffee" }))).status, 503);

  process.env.GOOGLE_MAPS_SERVER_API_KEY = "server-check-key";
  assert.equal((await POST(jsonRequest("not json"))).status, 400);
  assert.equal((await POST(jsonRequest({ query: "  " }))).status, 400);
  assert.equal((await POST(jsonRequest({ query: "coffee", lat: 16, lng: 400 }))).status, 400);

  const originalFetch = globalThis.fetch;
  const cafe = {
    type: "way", id: 24, center: { lat: 16.052, lon: 108.201 },
    tags: { name: "Corner Cafe", amenity: "cafe", "contact:website": "corner.example", "contact:email": "info@corner.example" },
  };
  const listed = openPlace(cafe);
  assert.ok(listed);
  const chain = openPlace({ ...cafe, tags: { ...cafe.tags, "brand:wikidata": "Q100" } });
  assert.ok(chain);
  assert.ok(compareLocalPlaces({ ...listed, lat: 16.051 }, chain, chain) < 0);
  const noSiteIndep = openPlace({ ...cafe, id: 26, tags: { name: "Tiny Bakery", shop: "bakery", email: "hi@tiny.example", opening_hours: "Mo-Su 07:00-18:00" } });
  assert.ok(noSiteIndep);
  const ranked = recommendPlaces([chain, listed, noSiteIndep], { lat: 16.052, lng: 108.201 }, 3);
  assert.equal(ranked[0].business.id, noSiteIndep.id);
  assert.equal(ranked[0].rank, 1);
  assert.ok(ranked[0].reasons.includes("No website listed"));
  assert.ok(ranked[0].reasons.includes("Independent local business"));
  assert.equal(ranked[0].verification.emailValid, true);
  assert.equal(ranked[0].verification.hasWebsite, false);
  assert.equal(ranked[2].business.id, chain.id);

  const verifiedUk = verifyBusiness({
    website: "https://www.sohocoffee.co.uk",
    email: "hello@sohocoffee.co.uk",
    phone: "+44 20 7946 0958",
    country: null,
    socials: [{ platform: "Instagram", url: "https://instagram.com/sohocoffee" }],
    hours: ["Mo-Fr 08:00-18:00"],
    address: "10 Dean St, London",
  });
  assert.equal(verifiedUk.country, "United Kingdom");
  assert.equal(verifiedUk.websiteHost, "sohocoffee.co.uk");
  assert.equal(verifiedUk.emailValid, true);
  assert.equal(verifiedUk.phoneValid, true);
  assert.equal(verifiedUk.readiness, "ready");
  assert.deepEqual(verifiedUk.missing, []);

  const fakeEmail = verifyBusiness({
    website: null, email: "test@example.com", phone: "123", country: "VN", socials: [], hours: [], address: "Address not provided",
  });
  assert.equal(fakeEmail.emailValid, false);
  assert.equal(fakeEmail.phoneValid, false);
  assert.equal(fakeEmail.country, "Vietnam");
  assert.equal(fakeEmail.readiness, "limited");
  assert.ok(fakeEmail.missing.includes("email") && fakeEmail.missing.includes("phone") && fakeEmail.missing.includes("website"));
  assert.equal(listed.website, "https://corner.example/");
  assert.equal(listed.email, "info@corner.example");
  const draft = { ...initialDraft(listed), note: "I couldn't find the hours on mobile." };
  assert.match(ownerMessage(listed, draft), /menu/);
  assert.ok(projectBrief(listed, draft).includes(draft.note));
  assert.ok(projectBrief(listed, draft).includes(listed.website));
  const unlisted = openPlace({ ...cafe, tags: { name: "Shop", website: "javascript:alert(1)", email: "a@b.test?bcc=x@y.test" } });
  assert.ok(unlisted);
  assert.equal(unlisted.website, null);
  assert.equal(unlisted.email, null);
  const socialShop = openPlace({ ...cafe, tags: { name: "Social Cafe", "contact:facebook": "socialcafe", "contact:instagram": "https://instagram.com/socialcafe", "contact:mobile": "+84 90 000 111" } });
  assert.ok(socialShop);
  assert.equal(socialShop.phone, "+84 90 000 111");
  assert.deepEqual(socialShop.socials, [
    { platform: "Facebook", url: "https://www.facebook.com/socialcafe" },
    { platform: "Instagram", url: "https://instagram.com/socialcafe" },
  ]);
  assert.match(ownerMessage(unlisted, initialDraft(unlisted)), /Do you already have one/);
  assert.equal((await POST(jsonRequest({ provider: "osm", lat: 91, lng: -185 }))).status, 400);
  assert.equal((await POST(jsonRequest({ provider: "osm", area: "  " }))).status, 400);
  assert.equal((await POST(jsonRequest(null))).status, 400);
  globalThis.fetch = async (url) => {
    assert.match(String(url), /^https:\/\/ovp\.dresel\.systems\/api-as\//);
    return Response.json({ elements: [cafe, { ...cafe, center: { lat: 50, lon: 50 } }] });
  };
  const local = await POST(jsonRequest({ provider: "osm", lat: 16.05, lng: 108.2 }));
  assert.equal(local.status, 200);
  assert.deepEqual((await local.json()).places, [listed]);
  let overpassQuery = "";
  globalThis.fetch = async (url) => {
    overpassQuery = decodeURIComponent(String(url));
    return Response.json({ elements: [cafe, { ...cafe, id: 25, center: { lat: 16.075, lon: 108.201 } }] });
  };
  const narrow = await POST(jsonRequest({ provider: "osm", lat: 16.05, lng: 108.2 }));
  assert.match(overpassQuery, /\(around:1000,/);
  assert.deepEqual((await narrow.json()).places, [listed]);
  const wide = await POST(jsonRequest({ provider: "osm", lat: 16.05, lng: 108.2, radius: 3000 }));
  assert.match(overpassQuery, /\(around:3000,/);
  assert.equal((await wide.json()).places.length, 2);
  await POST(jsonRequest({ provider: "osm", lat: 16.05, lng: 108.2, radius: 999 }));
  assert.match(overpassQuery, /\(around:1000,/);
  globalThis.fetch = async (url) => {
    if (!String(url).includes("nominatim")) return new Response("busy", { status: 503 });
    assert.equal(new URL(String(url)).searchParams.get("q"), "[cafe]");
    return Response.json([{ osm_type: "node", osm_id: 72, lat: "0", lon: "0.001", category: "amenity", type: "cafe", name: "Cafe" }]);
  };
  const backup = await POST(jsonRequest({ provider: "osm", lat: 0, lng: 0, category: "coffee" }));
  const limited = await backup.json();
  assert.equal(limited.places[0].name, "Cafe");
  assert.match(limited.notice, /Limited/);
  const upstream: { url: string; init?: RequestInit }[] = [];
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    upstream.push({ url: String(url), init: { ...init, headers: { ...(init?.headers as Record<string, string>) } } });
    return Response.json({
      places: [
        { id: "place-1", displayName: { text: "Corner Cafe" }, formattedAddress: "1 Main Street", location: { latitude: 16.05, longitude: 108.2 }, websiteUri: "https://corner.example" },
        { id: "broken" },
      ],
    });
  }) as typeof fetch;
  const ok = await POST(jsonRequest({ query: "coffee shop", lat: 16.05, lng: 108.2 }));
  assert.equal(ok.status, 200);
  const rawResponse = await ok.text();
  const data = JSON.parse(rawResponse);
  assert.equal(data.places.length, 1);
  assert.equal(data.places[0].name, "Corner Cafe");
  assert.deepEqual(data.center, { lat: 16.05, lng: 108.2 });
  const textCall = upstream[0];
  assert.equal(textCall?.url, "https://places.googleapis.com/v1/places:searchText");
  assert.equal((textCall?.init?.headers as Record<string, string>)["X-Goog-Api-Key"], "server-check-key");
  assert.ok(((textCall?.init?.headers as Record<string, string>)["X-Goog-FieldMask"]).includes("places.websiteUri"));
  assert.ok(!rawResponse.includes("server-check-key"));
  const upstreamBody = JSON.parse(String(textCall?.init?.body));
  assert.equal(upstreamBody.pageSize, 20);
  assert.equal(upstreamBody.locationBias.circle.radius, 12000);

  const nearby = await POST(jsonRequest({ query: "", lat: 16.05, lng: 108.2 }));
  assert.equal(nearby.status, 200);
  const nearbyCall = upstream[1];
  assert.equal(nearbyCall?.url, "https://places.googleapis.com/v1/places:searchNearby");
  const nearbyBody = JSON.parse(String(nearbyCall?.init?.body));
  assert.equal(nearbyBody.locationRestriction.circle.radius, 5000);
  assert.equal(nearbyBody.maxResultCount, 20);
  assert.ok(!("textQuery" in nearbyBody));
  const narrowBias = await POST(jsonRequest({ query: "coffee shop", lat: 16.05, lng: 108.2, radius: 3000 }));
  assert.equal(narrowBias.status, 200);
  assert.equal(JSON.parse(String(upstream[2]?.init?.body)).locationBias.circle.radius, 3000);
  await POST(jsonRequest({ query: "coffee shop", lat: 16.05, lng: 108.2, radius: 999 }));
  assert.equal(JSON.parse(String(upstream[3]?.init?.body)).locationBias.circle.radius, 12000);
  globalThis.fetch = (async () => Response.json({ error: { message: "API key not valid" } }, { status: 403 })) as typeof fetch;
  const rejected = await POST(jsonRequest({ query: "coffee" }));
  assert.equal(rejected.status, 502);
  assert.match((await rejected.json()).error, /API key/);

  globalThis.fetch = (async () => { throw new Error("offline"); }) as typeof fetch;
  assert.equal((await POST(jsonRequest({ query: "coffee" }))).status, 502);

  globalThis.fetch = originalFetch;
  delete process.env.GOOGLE_MAPS_SERVER_API_KEY;
  if (previousKey) process.env.GOOGLE_MAPS_SERVER_API_KEY = previousKey;
  console.log("Places checks passed for OpenStreetMap, Google, fallback search, website briefs and outreach.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
