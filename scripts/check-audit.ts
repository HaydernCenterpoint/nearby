import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { once } from "node:events";
import { analyzeHtml, AuditError, auditSite, fetchNodePinned, type AuditOptions } from "../src/lib/site-audit";
import { POST } from "../src/app/api/audit/route";

function fixture(name: string) {
  return readFileSync(new URL(`./fixtures/site-audit/${name}`, import.meta.url), "utf8");
}

function htmlResponse(html: string, init: ResponseInit = {}) {
  return new Response(html, { status: 200, ...init, headers: { "Content-Type": "text/html; charset=utf-8", ...init.headers } });
}

const publicLookup: NonNullable<AuditOptions["lookup"]> = async () => [{ address: "93.184.216.34", family: 4 }];
const fixedNow = () => new Date("2026-12-19T12:00:00.000Z");

async function expectAuditError(promise: Promise<unknown>, pattern: RegExp, status?: number) {
  await assert.rejects(promise, (error) => {
    assert.ok(error instanceof AuditError);
    assert.match(error.message, pattern);
    if (status !== undefined) assert.equal(error.status, status);
    return true;
  });
}

function request(body: unknown, client: string) {
  return new Request("http://localhost/api/audit", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": client },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

async function main() {
  const complete = fixture("complete.html");
  const opportunities = fixture("opportunities.html");
  const javascriptOnly = fixture("javascript-only.html");
  const calls: { url: string; init?: RequestInit }[] = [];
  const completeFetch = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init });
    return htmlResponse(complete);
  }) as typeof fetch;
  const audit = await auditSite("https://example.com", { fetchImpl: completeFetch, lookup: publicLookup, now: fixedNow });
  assert.equal(audit.finalUrl, "https://example.com/");
  assert.equal(audit.fetchedAt, "2026-12-19T12:00:00.000Z");
  assert.equal(audit.findings.length, 6);
  assert.ok(audit.findings.every((finding) => finding.status === "good"));
  assert.ok(audit.findings.every((finding) => finding.evidence.length > 0 && finding.sourceUrl === audit.finalUrl));
  assert.match(audit.findings.find((finding) => finding.id === "viewport")?.evidence ?? "", /<meta name="viewport"/);
  assert.match(audit.findings.find((finding) => finding.id === "phone")?.observed ?? "", /tel:\+84236123456/);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].init?.redirect, "manual");
  assert.equal(calls[0].init?.credentials, "omit");
  assert.equal(calls[0].init?.cache, "no-store");
  assert.ok(!Object.keys(calls[0].init?.headers ?? {}).some((header) => /^(cookie|authorization)$/i.test(header)));

  let pinnedHost = "";
  let pinnedPath = "";
  const pinnedServer = createServer((incoming, outgoing) => {
    pinnedHost = incoming.headers.host ?? "";
    pinnedPath = incoming.url ?? "";
    outgoing.writeHead(200, { "Content-Type": "text/html" });
    outgoing.end(complete);
  });
  pinnedServer.listen(0, "127.0.0.1");
  await once(pinnedServer, "listening");
  const address = pinnedServer.address();
  assert.ok(address && typeof address === "object");
  const pinnedPort = address.port;
  try {
    const pinned = await fetchNodePinned(new URL(`http://example.com:${pinnedPort}/pinned`), [{ address: "127.0.0.1", family: 4 }], { method: "GET" });
    try {
      assert.equal(await pinned.response.text(), complete);
    } finally {
      await pinned.close();
    }
  } finally {
    pinnedServer.close();
    await once(pinnedServer, "close");
  }
  assert.equal(pinnedHost, `example.com:${pinnedPort}`);
  assert.equal(pinnedPath, "/pinned");

  const gaps = await auditSite("http://example.com", {
    fetchImpl: async () => htmlResponse(opportunities), lookup: publicLookup, now: fixedNow,
  });
  assert.ok(gaps.findings.every((finding) => finding.status === "opportunity"));
  assert.match(gaps.findings.find((finding) => finding.id === "https")?.observed ?? "", /HTTP, not HTTPS/);
  assert.match(gaps.findings.find((finding) => finding.id === "metadata")?.observed ?? "", /meta description/);
  assert.match(gaps.findings.find((finding) => finding.id === "phone")?.evidence ?? "", /no anchor with an href beginning tel:/);
  assert.ok(gaps.findings.every((finding) => finding.suggestion.length > 20));

  const nestedSvg = analyzeHtml(`<!doctype html><html><head><title>Example</title><meta name="description" content="Example business"><meta name="viewport" content="width=device-width"></head><body>
    <a href="tel:+84236123456"><svg><use href="#phone"></use></svg>Call us</a>
    <a href="/services"><svg><use href="#services"></use></svg>Services</a>
    <p>Opening hours: 9am–5pm</p></body></html>`, "https://example.com/", 512, false, fixedNow().toISOString());
  assert.equal(nestedSvg.findings.find((finding) => finding.id === "phone")?.status, "good");
  assert.match(nestedSvg.findings.find((finding) => finding.id === "phone")?.observed ?? "", /tel:\+84236123456/);
  assert.equal(nestedSvg.findings.find((finding) => finding.id === "services")?.status, "good");

  let unexpectedFetch = 0;
  const blockedFetch = async () => {
    unexpectedFetch += 1;
    return htmlResponse(complete);
  };
  for (const url of [
    "file:///etc/passwd", "https://user:pass@example.com", "http://localhost", "http://127.0.0.1",
    "http://2130706433", "http://10.0.0.1", "http://169.254.169.254/latest/meta-data", "http://[::1]",
    "http://[::ffff:127.0.0.1]", "http://metadata.google.internal", "http://intranet",
  ]) {
    await expectAuditError(auditSite(url, { fetchImpl: blockedFetch, lookup: publicLookup }), /./, 400);
  }
  assert.equal(unexpectedFetch, 0);
  await expectAuditError(auditSite("https://example.com", {
    fetchImpl: blockedFetch, lookup: async () => [{ address: "10.20.30.40", family: 4 }],
  }), /resolves to a private/, 400);
  await expectAuditError(auditSite("https://example.com", {
    fetchImpl: blockedFetch, lookup: async () => [{ address: "93.184.216.34", family: 4 }, { address: "192.168.1.2", family: 4 }],
  }), /resolves to a private/, 400);
  assert.equal(unexpectedFetch, 0);

  let redirectCalls = 0;
  await expectAuditError(auditSite("https://example.com", {
    lookup: publicLookup,
    fetchImpl: async () => {
      redirectCalls += 1;
      return new Response(null, { status: 302, headers: { Location: "http://169.254.169.254/latest/meta-data" } });
    },
  }), /Private, local/, 400);
  assert.equal(redirectCalls, 1);

  const redirectedCalls: string[] = [];
  const redirected = await auditSite("http://example.com/start", {
    lookup: publicLookup,
    now: fixedNow,
    fetchImpl: async (url) => {
      redirectedCalls.push(String(url));
      if (redirectedCalls.length === 1) return new Response(null, { status: 301, headers: { Location: "https://example.com/welcome" } });
      return htmlResponse(complete);
    },
  });
  assert.deepEqual(redirectedCalls, ["http://example.com/start", "https://example.com/welcome"]);
  assert.equal(redirected.finalUrl, "https://example.com/welcome");
  assert.equal(redirected.findings.find((finding) => finding.id === "https")?.status, "good");

  const capped = await auditSite("https://example.com", {
    lookup: publicLookup,
    maxBytes: 512,
    fetchImpl: async () => htmlResponse(`${complete}\n<!-- ${"x".repeat(2048)} -->`),
  });
  assert.equal(capped.bytes, 512);
  assert.equal(capped.truncated, true);
  assert.match(capped.findings.find((finding) => finding.id === "phone")?.observed ?? "", /first 512 bytes/);

  await expectAuditError(auditSite("https://example.com", {
    lookup: publicLookup, fetchImpl: async () => htmlResponse(javascriptOnly),
  }), /needs JavaScript/, 422);
  await expectAuditError(auditSite("https://example.com", {
    lookup: publicLookup, fetchImpl: async () => new Response("{}", { headers: { "Content-Type": "application/json" } }),
  }), /did not return an HTML page/, 422);
  await expectAuditError(auditSite("https://example.com", {
    lookup: publicLookup, fetchImpl: async () => htmlResponse("not found", { status: 404 }),
  }), /HTTP 404/, 502);

  let failedBodyCancelled = false;
  const failedBody = new ReadableStream<Uint8Array>({
    pull() {},
    cancel() { failedBodyCancelled = true; },
  });
  await expectAuditError(auditSite("https://example.com", {
    lookup: publicLookup,
    fetchImpl: async () => new Response(failedBody, { status: 503, headers: { "Content-Type": "text/html" } }),
  }), /HTTP 503/, 502);
  assert.equal(failedBodyCancelled, true);

  let stalledDnsFetch = false;
  await expectAuditError(auditSite("https://example.com", {
    lookup: () => new Promise(() => {}),
    timeoutMs: 20,
    fetchImpl: async () => {
      stalledDnsFetch = true;
      return htmlResponse(complete);
    },
  }), /took too long/, 504);
  assert.equal(stalledDnsFetch, false);

  await expectAuditError(auditSite("https://example.com", {
    lookup: publicLookup, fetchImpl: async () => { throw new Error("offline"); },
  }), /could not be reached/, 502);
  await expectAuditError(auditSite("https://example.com", {
    lookup: publicLookup, fetchImpl: async () => { throw new DOMException("aborted", "AbortError"); },
  }), /took too long/, 504);

  const malformed = analyzeHtml("<html><head><title>&#99999999;</title></head><body>Example</body></html>", "https://example.com/", 100, false, fixedNow().toISOString());
  assert.equal(malformed.findings.length, 6);

  assert.equal((await POST(request("not json", "audit-invalid-json"))).status, 400);
  assert.equal((await POST(request({}, "audit-missing-url"))).status, 400);
  assert.equal((await POST(request({ url: "http://127.0.0.1" }, "audit-private-route"))).status, 400);

  const originalFetch = globalThis.fetch;
  const testGlobals = globalThis as { WebSocketPair?: unknown };
  const originalWebSocketPair = testGlobals.WebSocketPair;
  try {
    let routeInit: RequestInit | undefined;
    testGlobals.WebSocketPair = class {};
    globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      routeInit = init;
      return htmlResponse(complete);
    }) as typeof fetch;
    const response = await POST(request({ url: "https://93.184.216.34" }, "audit-valid-route"));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    const body = await response.json();
    assert.equal(body.audit.findings.length, 6);
    assert.equal(routeInit?.credentials, "omit");
  } finally {
    globalThis.fetch = originalFetch;
    if (originalWebSocketPair === undefined) delete testGlobals.WebSocketPair;
    else testGlobals.WebSocketPair = originalWebSocketPair;
  }

  console.log("Site audit checks passed for findings, evidence, SSRF blocking, redirects, caps, failures and API responses.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
