import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { demoPrompt, normalizeDemo } from "../src/lib/demo";
import { demoPhoneHref, ownerEmailHref } from "../src/lib/demo-actions";
import { DEMO_LANGUAGES, demoCopy, editionLanguage, isDemoLanguage } from "../src/lib/demo-copy";
import { normalizePlace } from "../src/lib/place-input";

async function main() {
  const existing = new Database(join(mkdtempSync(join(tmpdir(), "nearby-demos-")), "app.db"));
  existing.exec(`
    CREATE TABLE business_demos (
      id TEXT PRIMARY KEY,
      place_json TEXT NOT NULL,
      demo_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);
  existing.close();
  process.env.DATABASE_PATH = existing.name;
  const { deleteDemo, getDemo, listUserDemos, reserveDemo, saveDemo } = await import("../src/lib/demo-store");

  const place = normalizePlace({ id: "test-cafe", name: "Lan’s Corner Cafe", category: "Coffee", address: "1 Main Street", lat: 16.067, lng: 108.221, website: "https://example.com", hours: ["Mo-Su 07:00-19:00"] });
  assert.ok(place);
  const prompt = demoPrompt(place);
  assert.match(prompt, /Do not invent prices/);
  assert.match(prompt, /Lan’s Corner Cafe/);
  assert.match(prompt, /in English\.$/m);
  assert.match(demoPrompt(place, "vi"), /in Vietnamese\.$/m);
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
  const demo = normalizeDemo(raw, "vi");
  assert.ok(demo);
  assert.equal(demo.palette, "terracotta");
  assert.equal(demo.language, "vi");
  assert.equal(normalizeDemo(raw)?.language, "en");
  assert.equal(normalizeDemo({ ...raw, services: [] }), null);
  assert.equal(normalizeDemo({ ...raw, palette: "purple" })?.palette, "sage");
  assert.equal(normalizePlace({ name: "x", category: "Coffee", lat: 16, lng: 108 }), null);
  assert.equal(demoPhoneHref("+84 (90) 123-4567"), "tel:+84901234567");
  assert.equal(demoPhoneHref(null), null);
  assert.equal(demoPhoneHref("not listed"), null);
  const ownerDraft = ownerEmailHref({ email: "owner@example.com", subject: demo.emailSubject, body: demo.emailBody, previewUrl: "https://nearby.example/demo/test-cafe" });
  assert.ok(ownerDraft.startsWith("mailto:owner@example.com?subject="));
  assert.match(decodeURIComponent(ownerDraft), /Open the independent preview: https:\/\/nearby\.example\/demo\/test-cafe/);
  assert.match(decodeURIComponent(ownerDraft), /I made a simple homepage concept/);
  assert.equal(ownerEmailHref({ subject: "Idea", body: "Draft", previewUrl: "/demo/test-cafe" }).startsWith("mailto:?subject="), true);

  for (const code of DEMO_LANGUAGES) {
    const copy = demoCopy(code);
    assert.ok(copy.disclaimer && copy.know && copy.story && copy.directions && copy.ready && copy.listing && copy.back && copy.footer);
    assert.ok(copy.call.includes("{phone}"));
  }
  assert.equal(demoCopy("vn"), demoCopy("en"));
  assert.equal(isDemoLanguage("vi"), true);
  assert.equal(isDemoLanguage("vn"), false);
  assert.equal(editionLanguage("world"), "en");
  assert.equal(editionLanguage("uk"), "en");
  assert.equal(editionLanguage("de"), "de");
  assert.equal(editionLanguage("vn"), "vi");
  assert.equal(editionLanguage("in"), "hi");
  assert.equal(editionLanguage("ua"), "uk");
  assert.equal(editionLanguage("th"), "th");

  const first = await saveDemo(place, demo, "user-1");
  const second = await saveDemo(place, demo, "user-2");
  assert.equal((await getDemo(first.id))?.demo.headline, demo.headline);
  assert.equal(await getDemo("short"), null);
  assert.deepEqual(await listUserDemos("user-1"), [{ id: first.id, name: place.name, createdAt: first.createdAt }]);
  assert.deepEqual((await listUserDemos("user-2")).map((item) => item.id), [second.id]);

  assert.equal(await reserveDemo("user-1", 2, 3), true);
  assert.equal(await reserveDemo("user-1", 2, 3), true);
  assert.equal(await reserveDemo("user-1", 2, 3), false);
  assert.equal(await reserveDemo("user-2", 2, 3), true);
  assert.equal(await reserveDemo("user-1", 2, 5), false);
  assert.equal(await deleteDemo(first.id, "user-2"), false);
  assert.equal(await deleteDemo(first.id, "user-1"), true);
  assert.equal(await getDemo(first.id), null);
  assert.equal(await reserveDemo("user-1", 2, 5), false);
  assert.equal(await deleteDemo(second.id, "user-2"), true);
  const ledger = new Database(existing.name);
  ledger.prepare("UPDATE demo_usage SET created_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-10 minutes')").run();
  assert.equal(await reserveDemo("user-1", 5, 2), false);
  assert.equal(await reserveDemo("user-2", 5, 2), true);
  const columns = ledger.prepare("PRAGMA table_info(business_demos)").all() as { name: string }[];
  assert.ok(columns.some((column) => column.name === "user_id"));
  console.log("Demo prompt, validation, place input and demo store checks passed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
