import assert from "node:assert/strict";
import { demoPrompt, normalizeDemo } from "../src/lib/demo";
import { normalizePlace } from "../src/lib/place-input";

const place = normalizePlace({ id: "test-cafe", name: "Lan’s Corner Cafe", category: "Coffee", address: "1 Main Street", lat: 16.067, lng: 108.221, website: "https://example.com", hours: ["Mo-Su 07:00-19:00"] });
assert.ok(place);
const prompt = demoPrompt(place);
assert.match(prompt, /Do not invent prices/);
assert.match(prompt, /Lan’s Corner Cafe/);
const raw = {
  headline: "Coffee, close to home.",
  intro: "A warm neighborhood cafe in Da Nang. Visit for a cup and a place to pause.",
  cta: "Visit today",
  ctaDetail: "Find the cafe on the map and check its opening hours before you go.",
  services: [{ name: "Coffee", detail: "Ask the cafe about its current drinks and seasonal options." }, { name: "Visit", detail: "Use the map to see the exact location and directions." }],
  story: "Lan’s Corner Cafe is part of the local neighborhood. Confirm the details with the owner before visiting.",
  palette: "terracotta",
  sections: [{ heading: "Before you go", body: "Call or open the listing for the latest hours and availability." }],
  emailSubject: "A quick idea for Lan’s Corner Cafe",
  emailBody: "Hi Lan’s Corner Cafe team, I made a simple homepage concept to make your cafe easier to find online. Would you like to take a look?",
};
const demo = normalizeDemo(raw);
assert.ok(demo);
assert.equal(demo.palette, "terracotta");
assert.equal(normalizeDemo({ ...raw, services: [] }), null);
assert.equal(normalizeDemo({ ...raw, palette: "purple" })?.palette, "sage");
assert.equal(normalizePlace({ name: "x", category: "Coffee", lat: 16, lng: 108 }), null);
console.log("Demo prompt, validation, and place input checks passed.");
