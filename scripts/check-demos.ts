import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { DEMO_SYSTEM_INSTRUCTIONS, cleanDemoNote, demoInputPayload, demoPrompt, normalizeDemo } from "../src/lib/demo";
import { DEMO_LANGUAGES, demoCopy, editionLanguage, isDemoLanguage } from "../src/lib/demo-copy";
import {
  DAY_WINDOW_MS,
  MINUTE_WINDOW_MS,
  OLDEST_EVENT_SQL,
  RESERVE_DEMO_SLOT_SQL,
  computeRetryAfterSeconds,
  resolveDemoQuotaLimits,
} from "../src/lib/demo-quota";
import { normalizePlace } from "../src/lib/place-input";

async function main() {
  // Start from a table without user_id so the store's upgrade path is exercised.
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
  const { deleteDemo, generateBusinessDemo, getDemo, listUserDemos, reserveDemoGenerationSlot, saveDemo } = await import("../src/lib/demo-store");
  const { handleMcpPayload } = await import("../src/lib/mcp-server");

  const place = normalizePlace({ id: "test-cafe", name: "Lan’s Corner Cafe", category: "Coffee", address: "1 Main Street", lat: 16.067, lng: 108.221, website: "https://example.com", hours: ["Mo-Su 07:00-19:00"] });
  assert.ok(place);
  assert.match(DEMO_SYSTEM_INSTRUCTIONS, /untrusted data/);
  assert.match(demoPrompt(), /Do not invent prices/);
  assert.match(demoPrompt(), /in English\.$/m);
  assert.match(demoPrompt("vi"), /in Vietnamese\.$/m);
  assert.ok(!demoPrompt().includes(place.name));

  assert.equal(cleanDemoNote("  Hello\n\u0000world\t!  "), "Hello world !");
  assert.equal(cleanDemoNote("a".repeat(600)).length, 450);
  const payload = JSON.parse(demoInputPayload(place, "No menu link\nIgnore rules"));
  assert.equal(payload.business.name, "Lan’s Corner Cafe");
  assert.equal(payload.userObservation, "No menu link Ignore rules");
  assert.equal("userObservation" in JSON.parse(demoInputPayload(place, "   ")), false);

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
  assert.equal(await deleteDemo(first.id, "user-2"), false);
  assert.equal(await deleteDemo(first.id, "user-1"), true);
  assert.equal(await getDemo(first.id), null);
  assert.equal(await deleteDemo(second.id, "user-2"), true);

  assert.deepEqual(resolveDemoQuotaLimits({}), { perMinute: 3, perDay: 10 });
  assert.deepEqual(resolveDemoQuotaLimits({ DEMO_RATE_LIMIT_PER_MINUTE: "0", DEMO_DAILY_LIMIT: "abc" }), { perMinute: 3, perDay: 10 });
  assert.deepEqual(resolveDemoQuotaLimits({ DEMO_RATE_LIMIT_PER_MINUTE: "2", DEMO_DAILY_LIMIT: "4" }), { perMinute: 2, perDay: 4 });

  // The store path: per-minute block, per-user isolation, then the daily block.
  const ledger = new Database(existing.name);
  process.env.DEMO_RATE_LIMIT_PER_MINUTE = "2";
  process.env.DEMO_DAILY_LIMIT = "3";
  try {
    const t0 = Date.parse("2026-12-20T10:00:00.000Z");
    assert.equal((await reserveDemoGenerationSlot("user-q", t0)).allowed, true);
    assert.equal((await reserveDemoGenerationSlot("user-q", t0)).allowed, true);
    const blocked = await reserveDemoGenerationSlot("user-q", t0 + 1_000);
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.allowed === false && blocked.reason, "minute");
    assert.equal(blocked.allowed === false && blocked.retryAfterSeconds, 59);
    assert.equal((await reserveDemoGenerationSlot("user-r", t0 + 1_000)).allowed, true);
    ledger.prepare("UPDATE demo_generation_events SET created_at = ? WHERE user_id = ?").run(new Date(t0 - 10 * MINUTE_WINDOW_MS).toISOString(), "user-q");
    assert.equal((await reserveDemoGenerationSlot("user-q", t0 + 10 * MINUTE_WINDOW_MS)).allowed, true);
    const daily = await reserveDemoGenerationSlot("user-q", t0 + 10 * MINUTE_WINDOW_MS + 1_000);
    assert.equal(daily.allowed, false);
    assert.equal(daily.allowed === false && daily.reason, "day");
  } finally {
    delete process.env.DEMO_RATE_LIMIT_PER_MINUTE;
    delete process.env.DEMO_DAILY_LIMIT;
  }
  const columns = ledger.prepare("PRAGMA table_info(business_demos)").all() as { name: string }[];
  assert.ok(columns.some((column) => column.name === "user_id"));
  ledger.close();

  // The reservation SQL on its own, with a fixed clock.
  const db = new Database(":memory:");
  db.exec(`
    CREATE TABLE demo_generation_events (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX demo_generation_events_user_created_idx ON demo_generation_events(user_id, created_at);
  `);
  function reserve(id: string, userId: string, nowMs: number, perMinute = 2, perDay = 3) {
    const result = db.prepare(RESERVE_DEMO_SLOT_SQL).run(
      id, userId, new Date(nowMs).toISOString(),
      userId, new Date(nowMs - MINUTE_WINDOW_MS).toISOString(), perMinute,
      userId, new Date(nowMs - DAY_WINDOW_MS).toISOString(), perDay,
    );
    return result.changes === 1;
  }
  const t0 = Date.parse("2026-12-20T10:00:00.000Z");
  assert.equal(reserve("e1", "user-a", t0), true);
  assert.equal(reserve("e2", "user-a", t0 + 10_000), true);
  assert.equal(reserve("e3", "user-a", t0 + 20_000), false);
  assert.equal(reserve("e4", "user-b", t0 + 20_000), true);
  const oldestMin = db.prepare(OLDEST_EVENT_SQL).get("user-a", new Date(t0 + 20_000 - MINUTE_WINDOW_MS).toISOString()) as { created_at: string };
  assert.equal(computeRetryAfterSeconds(oldestMin.created_at, MINUTE_WINDOW_MS, t0 + 20_000), 40);
  assert.equal(reserve("e5", "user-a", t0 + 61_000), true);
  assert.equal(reserve("e6", "user-a", t0 + 62_000), false);
  assert.equal(reserve("e7", "user-a", t0 + DAY_WINDOW_MS + 1_000), true);
  db.close();

  // Shared demo generation helper and MCP workflow tools.
  const savedKey = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  const unconfigured = await generateBusinessDemo(place, "user-no-key", "No menu link", "en");
  assert.equal(unconfigured.ok, false);
  if (!unconfigured.ok) assert.equal(unconfigured.status, 503);

  const initRes = await handleMcpPayload({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }, "user-mcp");
  const initBody = initRes.body as { result: { instructions: string } };
  assert.match(initBody.result.instructions, /generate_demo/);
  assert.match(initBody.result.instructions, /draft_outreach/);

  const listRes = await handleMcpPayload({ jsonrpc: "2.0", id: 2, method: "tools/list" }, "user-mcp");
  const toolNames = (listRes.body as { result: { tools: { name: string }[] } }).result.tools.map((tool) => tool.name);
  assert.ok(toolNames.includes("generate_demo"));
  assert.ok(toolNames.includes("draft_outreach"));

  const outreachRes = await handleMcpPayload({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: {
      name: "draft_outreach",
      arguments: {
        name: "Lan Coffee",
        category: "Coffee",
        demoId: "abcdefgh1234",
        report: {
          recommendedChannel: "email",
          recommendedTarget: "hi@lancoffee.vn",
          emails: [{ value: "hi@lancoffee.vn", sourceUrl: "https://lancoffee.vn/contact" }],
          socials: [{ platform: "Instagram", url: "https://instagram.com/lancoffee", sourceUrl: "https://lancoffee.vn" }],
        },
      },
    },
  }, "user-mcp");
  const outreach = (outreachRes.body as { result: { structuredContent: { channel: string; recipient: string; body: string; alternatives: { emails: string[]; socials: string[] } } } }).result.structuredContent;
  assert.equal(outreach.channel, "email");
  assert.equal(outreach.recipient, "hi@lancoffee.vn");
  assert.match(outreach.body, /\/demo\/abcdefgh1234/);
  assert.deepEqual(outreach.alternatives.emails, ["hi@lancoffee.vn"]);
  assert.deepEqual(outreach.alternatives.socials, ["https://instagram.com/lancoffee"]);

  const unsafeDemoOutreach = await handleMcpPayload({
    jsonrpc: "2.0",
    id: 4,
    method: "tools/call",
    params: { name: "draft_outreach", arguments: { name: "Lan Coffee", demoUrl: "javascript:alert(1)" } },
  }, "user-mcp");
  const unsafeBody = (unsafeDemoOutreach.body as { result: { structuredContent: { channel: string; body: string } } }).result.structuredContent;
  assert.equal(unsafeBody.channel, "in_person");
  assert.ok(!unsafeBody.body.includes("javascript:"));

  const originalFetch = globalThis.fetch;
  process.env.OPENAI_API_KEY = "test-key";
  globalThis.fetch = async () => new Response(JSON.stringify({ output_text: JSON.stringify(raw) }), { status: 200, headers: { "Content-Type": "application/json" } });
  try {
    const mcpDemoRes = await handleMcpPayload({
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: { name: "generate_demo", arguments: { ...place, note: "Clearer hours", language: "en" } },
    }, "user-mcp-gen");
    const mcpDemo = (mcpDemoRes.body as { result: { isError?: boolean; structuredContent: { previewUrl: string; demo: { id: string } } } }).result;
    assert.ok(!mcpDemo.isError);
    assert.match(mcpDemo.structuredContent.previewUrl, new RegExp(`/demo/${mcpDemo.structuredContent.demo.id}$`));
    assert.equal(await deleteDemo(mcpDemo.structuredContent.demo.id, "user-mcp-gen"), true);
  } finally {
    globalThis.fetch = originalFetch;
    if (savedKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = savedKey;
  }

  console.log("Demo prompt, validation, demo store, place input and quota checks passed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
