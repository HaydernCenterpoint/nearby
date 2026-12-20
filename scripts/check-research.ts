import assert from "node:assert/strict";
import { isSafePublicUrl, parseBusinessHtml, researchBusiness } from "../src/lib/research";
import { consumeRateLimit, getCache, setCache } from "../src/lib/rate-limit";

async function main() {
  // SSRF checks
  assert.ok(isSafePublicUrl("https://example.com"));
  assert.ok(isSafePublicUrl("http://cafe.vn/about"));
  assert.equal(isSafePublicUrl("javascript:alert(1)"), null);
  assert.equal(isSafePublicUrl("file:///etc/passwd"), null);
  assert.equal(isSafePublicUrl("http://localhost:3000"), null);
  assert.equal(isSafePublicUrl("http://127.0.0.1/secret"), null);
  assert.equal(isSafePublicUrl("http://169.254.169.254/latest/meta-data/"), null);
  assert.equal(isSafePublicUrl("http://10.0.0.5/"), null);
  assert.equal(isSafePublicUrl("http://192.168.1.1/"), null);
  assert.equal(isSafePublicUrl("http://172.16.0.1/"), null);
  assert.equal(isSafePublicUrl("http://[::1]/"), null);
  assert.equal(isSafePublicUrl("http://metadata/"), null);
  assert.equal(isSafePublicUrl("https://user:pass@example.com/"), null);

  // HTML extraction checks
  const html = `
    <html>
      <head>
        <title>Lan&rsquo;s Coffee &amp; Bakery</title>
        <meta name="description" content="Small neighborhood roastery in Da Nang.">
        <script type="application/ld+json">
          {"@type":"CafeOrCoffeeShop","sameAs":["https://www.instagram.com/lanscoffee/","https://zalo.me/0901234567"]}
        </script>
      </head>
      <body>
        <h1>Morning coffee in Da Nang</h1>
        <h2>Fresh pastries daily</h2>
        <a href="mailto:hello@lanscoffee.vn?subject=Hi">Email us</a>
        <a href="tel:+84 90 123 4567">Call</a>
        <a href="https://facebook.com/lanscoffee?ref=home">Facebook</a>
        <a href="https://facebook.com/sharer/sharer.php?u=https://lanscoffee.vn">Share</a>
        <a href="mailto:tracker@sentry.io">Ignore</a>
        <a href="/contact">Contact us</a>
        <p>Also reach us at owner@lanscoffee.vn</p>
      </body>
    </html>
  `;
  const parsed = parseBusinessHtml(html, "https://lanscoffee.vn/");
  assert.equal(parsed.title, "Lan’s Coffee & Bakery");
  assert.equal(parseBusinessHtml("<title>Caf&#xE9; &mdash; Open</title>", "https://lanscoffee.vn/").title, "Café — Open");
  assert.equal(parsed.description, "Small neighborhood roastery in Da Nang.");
  assert.deepEqual(parsed.headings, ["Morning coffee in Da Nang", "Fresh pastries daily"]);
  assert.deepEqual(parsed.emails.map((e) => e.value), ["hello@lanscoffee.vn", "owner@lanscoffee.vn"]);
  assert.equal(parsed.phones[0]?.value, "+84 90 123 4567");
  assert.deepEqual(parsed.socials.map((s) => s.platform).sort(), ["Facebook", "Instagram", "Zalo"]);
  assert.deepEqual(parsed.contactLinks, ["https://lanscoffee.vn/contact"]);

  // No-website fallback
  const noSite = await researchBusiness({
    name: "Corner Shop",
    category: "Bakery",
    website: null,
    phone: "+84 236 000 111",
    email: null,
    mapsUrl: "https://www.openstreetmap.org/node/1",
  });
  assert.equal(noSite.recommendedChannel, "phone");
  assert.equal(noSite.recommendedTarget, "+84 236 000 111");
  assert.ok(noSite.warnings.length > 0);

  // Social tags from OpenStreetMap still surface with no website.
  const socialOnly = await researchBusiness({
    name: "Social Shop",
    category: "Cafe",
    website: null,
    phone: null,
    email: null,
    socials: [{ platform: "Instagram", url: "https://instagram.com/socialshop" }],
    mapsUrl: "https://www.openstreetmap.org/node/3",
  });
  assert.equal(socialOnly.recommendedChannel, "social");
  assert.equal(socialOnly.recommendedTarget, "https://instagram.com/socialshop");

  // Mocked live fetch + contact redirect
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (url: string | URL | Request) => {
    const target = String(url);
    if (target === "https://lanscoffee.vn/") {
      return new Response(
        `<html><head><title>Lan Coffee</title></head><body><a href="/contact">Contact</a><a href="https://x.com/lancoffee">X</a></body></html>`,
        { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } },
      );
    }
    if (target === "https://lanscoffee.vn/contact") {
      return new Response(
        `<html><body><a href="mailto:hi@lanscoffee.vn">Email</a></body></html>`,
        { status: 200, headers: { "Content-Type": "text/html" } },
      );
    }
    return new Response("Not found", { status: 404 });
  }) as typeof fetch;
  try {
    const report = await researchBusiness({
      name: "Lan Coffee",
      category: "Cafe",
      website: "https://lanscoffee.vn/",
      phone: null,
      email: null,
      mapsUrl: "https://www.openstreetmap.org/node/2",
    });
    assert.equal(report.recommendedChannel, "email");
    assert.equal(report.recommendedTarget, "hi@lanscoffee.vn");
    assert.equal(report.emails[0]?.sourceUrl, "https://lanscoffee.vn/contact");
    assert.equal(report.socials[0]?.platform, "X");
  } finally {
    globalThis.fetch = originalFetch;
  }

  // Durable rate-limit & cache checks
  process.env.DATABASE_PATH = ":memory:";
  delete process.env.NEARBY_DISABLE_CACHE;
  const t0 = 1_700_000_000_000;
  assert.equal((await consumeRateLimit({ bucket: "test", key: "ip1", limit: 2, windowMs: 60_000, nowMs: t0 })).allowed, true);
  assert.equal((await consumeRateLimit({ bucket: "test", key: "ip1", limit: 2, windowMs: 60_000, nowMs: t0 + 1_000 })).allowed, true);
  const blocked = await consumeRateLimit({ bucket: "test", key: "ip1", limit: 2, windowMs: 60_000, nowMs: t0 + 2_000 });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.allowed === false && blocked.retryAfterSeconds, 58);
  assert.equal((await consumeRateLimit({ bucket: "test", key: "ip2", limit: 2, windowMs: 60_000, nowMs: t0 + 2_000 })).allowed, true);
  assert.equal((await consumeRateLimit({ bucket: "test", key: "ip1", limit: 2, windowMs: 60_000, nowMs: t0 + 61_000 })).allowed, true);

  await setCache("k1", { ok: true }, 5_000, t0);
  assert.deepEqual(await getCache("k1", t0 + 1_000), { ok: true });
  assert.equal(await getCache("k1", t0 + 6_000), null);

  console.log("Research SSRF, HTML extraction, rate-limit, and cache checks passed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
