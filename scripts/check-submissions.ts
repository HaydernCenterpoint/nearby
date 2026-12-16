import assert from "node:assert/strict";
import { normalizeSubmission, submissionToPlace } from "../src/lib/submissions";

const valid = normalizeSubmission({
  name: "  Lan’s   Corner Cafe  ", category: "Coffee", address: "1 Main Street",
  lat: 16.0671234, lng: 108.2215678, website: "example.com/menu", phone: "+84 (236) 123-456",
});
assert.equal(valid.ok, true);
if (!valid.ok) throw new Error("Expected valid submission");
assert.equal(valid.value.name, "Lan’s Corner Cafe");
assert.equal(valid.value.website, "https://example.com/menu");
assert.equal(valid.value.lat, 16.067123);
assert.equal(valid.value.phone, "+84 (236) 123-456");

assert.equal(normalizeSubmission({ name: "A", category: "Coffee", lat: 16, lng: 108 }).ok, false);
assert.equal(normalizeSubmission({ name: "Cafe", category: "", lat: 16, lng: 108 }).ok, false);
assert.equal(normalizeSubmission({ name: "Cafe", category: "Coffee", lat: 91, lng: 108 }).ok, false);
assert.equal(normalizeSubmission({ name: "Cafe", category: "Coffee", lat: 16, lng: 108, website: "javascript:alert(1)" }).ok, false);
assert.equal(normalizeSubmission({ name: "Cafe", category: "Coffee", lat: 16, lng: 108, phone: "abc" }).ok, false);
assert.equal(normalizeSubmission(null).ok, false);

const place = submissionToPlace({
  id: 7, name: valid.value.name, category: valid.value.category, address: "", lat: valid.value.lat, lng: valid.value.lng,
  website: valid.value.website, phone: valid.value.phone, status: "approved", createdAt: "2026-12-16T00:00:00.000Z",
});
assert.equal(place.id, "community-7");
assert.equal(place.source, "community");
assert.equal(place.address, "Address not provided");
assert.match(place.mapsUrl, /^https:\/\/www\.google\.com\/maps\/search/);
console.log("Submission validation checks passed.");
