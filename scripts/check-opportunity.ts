import assert from "node:assert/strict";
import { OPPORTUNITY_WEIGHTS, rankOpportunities, scoreOpportunity } from "../src/lib/opportunity";
import { comparePlacesByDistance, type Place, type Position } from "../src/lib/places";

const center: Position = { lat: 16.067, lng: 108.221 };

function fixture(id: string, overrides: Partial<Place> = {}): Place {
  return {
    id,
    name: `Fixture ${id}`,
    category: "Coffee Shop",
    address: "1 Test Street",
    lat: center.lat,
    lng: center.lng,
    rating: null,
    reviewCount: null,
    website: "https://example.com",
    phone: null,
    chainTagged: true,
    mapsUrl: "https://example.com/map",
    hours: ["Mo-Su 08:00-18:00"],
    openNow: null,
    photoName: null,
    ...overrides,
  };
}

function reasonPoints(place: Place, point: Position | null = center) {
  return scoreOpportunity(place, point).reasons.map((reason) => reason.points);
}

const best = fixture("best", { website: null, hours: [], chainTagged: false });
const bestScore = scoreOpportunity(best, center);
assert.equal(bestScore.score, 100);
assert.deepEqual(reasonPoints(best), [40, 20, 15, 25]);
assert.deepEqual(bestScore.reasons.map((reason) => reason.id), ["no-website", "no-hours", "no-chain-tag", "distance-500m"]);
assert.equal(bestScore.reasons.reduce((total, reason) => total + reason.points, 0), bestScore.score);
assert.equal(OPPORTUNITY_WEIGHTS.noWebsite + OPPORTUNITY_WEIGHTS.noHours + OPPORTUNITY_WEIGHTS.noChainTag + OPPORTUNITY_WEIGHTS.distance, 100);

const unknownChain = fixture("unknown-chain", { chainTagged: undefined });
const knownChain = fixture("known-chain", { chainTagged: true });
assert.equal(scoreOpportunity(unknownChain, center).score, scoreOpportunity(knownChain, center).score);
assert.equal(scoreOpportunity(unknownChain, center).reasons[2].id, "chain-unknown");
assert.equal(scoreOpportunity(unknownChain, center).reasons[2].points, 0);

const withoutCenter = scoreOpportunity(unknownChain, null);
assert.equal(withoutCenter.distanceMeters, null);
assert.equal(withoutCenter.reasons[3].id, "distance-unknown");
assert.equal(withoutCenter.reasons[3].points, 0);
assert.equal(withoutCenter.score, 0);
assert.equal(scoreOpportunity(unknownChain, { lat: Number.NaN, lng: center.lng }).reasons[3].id, "distance-unknown");

const distanceCases = [
  { lat: center.lat + 0.004, expected: "distance-500m", points: 25 },
  { lat: center.lat + 0.008, expected: "distance-1km", points: 20 },
  { lat: center.lat + 0.02, expected: "distance-3km", points: 15 },
  { lat: center.lat + 0.04, expected: "distance-5km", points: 10 },
  { lat: center.lat + 0.08, expected: "distance-10km", points: 5 },
  { lat: center.lat + 0.2, expected: "distance-far", points: 0 },
];
for (const test of distanceCases) {
  const result = scoreOpportunity(fixture(test.expected, { lat: test.lat }), center);
  assert.equal(result.reasons[3].id, test.expected);
  assert.equal(result.reasons[3].points, test.points);
}

const nearbyIndependent = fixture("nearby-independent", { website: null, hours: [], chainTagged: false, lat: center.lat + 0.04 });
const listedNearby = fixture("listed-nearby", { chainTagged: false });
const listedFar = fixture("listed-far", { lat: center.lat + 0.2 });
const fixtures = [listedFar, listedNearby, best, nearbyIndependent];
const originalOrder = fixtures.map((place) => place.id);
const ranked = rankOpportunities(fixtures, center);
assert.deepEqual(ranked.map((item) => item.place.id), ["best", "nearby-independent", "listed-nearby", "listed-far"]);
assert.deepEqual(fixtures.map((place) => place.id), originalOrder, "Ranking must not mutate the input array");
assert.deepEqual(rankOpportunities(fixtures, center), ranked, "Repeated ranking must be identical");
assert.deepEqual(rankOpportunities([...fixtures].reverse(), center), ranked, "Explicit tie-breakers must make ranking independent of input order");

const tieA = fixture("a", { website: null, hours: [], chainTagged: false });
const tieB = fixture("b", { website: null, hours: [], chainTagged: false });
assert.deepEqual(rankOpportunities([tieB, tieA], center).map((item) => item.place.id), ["a", "b"]);
assert.deepEqual(rankOpportunities([tieB, tieA], null).map((item) => item.place.id), ["a", "b"]);
assert.ok(rankOpportunities(fixtures, center).every((item) => item.reasons.length === 4 && item.reasons.every((reason) => reason.label.length > 0)));

const nearer = fixture("nearer", { lat: center.lat + 0.001 });
const farther = fixture("farther", { lat: center.lat + 0.01 });
assert.ok(comparePlacesByDistance(nearer, farther, center) < 0);
assert.ok(comparePlacesByDistance(farther, nearer, center) > 0);
assert.ok(comparePlacesByDistance(fixture("b"), fixture("a"), center) > 0);

console.log("Opportunity checks passed for weights, reason chips, unknown signals, distance tiers, and deterministic ordering.");
