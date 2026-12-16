import fixtures from "./listings.js";

const DEFAULT_CENTER = { lat: 16.067, lng: 108.221 };
const categories = { all: "All places", coffee: "Coffee", food: "Food", bakery: "Bakeries", beauty: "Beauty" };

function formatCategory(value) {
  if (!value) return "Local business";
  return value.replaceAll("_", " ").replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase()).replace(/\bAnd\b/g, "and");
}

function businessType(category) {
  if (/cafe|coffee|tea house/i.test(category)) return "coffee";
  if (/restaurant|fast food|bar$|pub|ice cream|food/i.test(category)) return "food";
  if (/bakery|pastry|confectionery/i.test(category)) return "bakery";
  if (/beauty|salon|hair|barber|nail|massage|spa\b/i.test(category)) return "beauty";
  return "all";
}

function safeUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.includes(":") ? value : `https://${value}`);
    if (url.username || url.password) return null;
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function distance(a, b) {
  const radians = Math.PI / 180;
  const dLat = (a.lat - b.lat) * radians;
  const dLng = (a.lng - b.lng) * radians;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * radians) * Math.cos(b.lat * radians) * Math.sin(dLng / 2) ** 2;
  return Math.round(12_742_000 * Math.asin(Math.min(1, Math.sqrt(h))));
}

function normalizePlace(item) {
  const tags = item.tags || {};
  const lat = item.lat ?? item.center?.lat;
  const lng = item.lon ?? item.center?.lon;
  if (typeof tags.name !== "string" || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const category = tags.shop || tags.amenity || tags.craft || tags.office;
  const street = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
  const address = [street, tags["addr:suburb"] || tags["addr:district"], tags["addr:city"]].filter(Boolean).join(", ");
  const phone = typeof (tags.phone || tags["contact:phone"]) === "string" ? (tags.phone || tags["contact:phone"]).split(";")[0].trim() : null;
  return {
    id: `osm-${item.type}-${item.id}`,
    name: tags.name,
    category: category && category !== "yes" ? formatCategory(category) : "Local business",
    address: tags["addr:full"] || address || "Address not provided",
    lat, lng,
    website: safeUrl(tags.website || tags["contact:website"] || tags.url),
    phone,
    hours: tags.opening_hours ? [tags.opening_hours] : [],
    mapsUrl: `https://www.openstreetmap.org/${item.type}/${item.id}`,
  };
}

const places = fixtures.map(normalizePlace).filter(Boolean).sort((a, b) => distance(a, DEFAULT_CENTER) - distance(b, DEFAULT_CENTER));

export const TOOLS = [
  {
    name: "search_businesses",
    description: "Search the bundled Đà Nẵng business snapshot by name, category, address or website status. This public plugin is read-only.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Name, category or address words." },
        category: { type: "string", enum: Object.keys(categories), description: "Business type filter." },
        website: { type: "string", enum: ["any", "listed", "missing"], description: "Filter by whether a website is listed." },
        limit: { type: "integer", minimum: 1, maximum: 50 },
      },
    },
  },
  {
    name: "get_business",
    description: "Get full details for one business in the bundled snapshot by listing id.",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
  },
  {
    name: "create_proposal",
    description: "Create a website review brief and owner message for a business in the bundled snapshot.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        note: { type: "string", description: "Optional verified observation." },
        idea: { type: "string", description: "Optional proposed improvement." },
      },
      required: ["id"],
    },
  },
];

function search(args) {
  const query = typeof args.query === "string" ? args.query.trim().toLowerCase() : "";
  const words = query.split(/\s+/).filter(Boolean);
  const category = typeof args.category === "string" && args.category in categories ? args.category : "all";
  const website = args.website === "listed" || args.website === "missing" ? args.website : "any";
  const rawLimit = typeof args.limit === "number" ? args.limit : 10;
  const limit = Math.min(50, Math.max(1, Math.floor(Number.isFinite(rawLimit) ? rawLimit : 10)));
  const matches = places.filter((place) => {
    if (website === "listed" && !place.website) return false;
    if (website === "missing" && place.website) return false;
    if (category !== "all" && businessType(place.category) !== category) return false;
    const type = businessType(place.category);
    const typeWords = type === "coffee" ? "coffee cafe" : type === "food" ? "food restaurant" : type === "bakery" ? "bakery bread" : type === "beauty" ? "beauty salon" : "";
    const text = `${place.name} ${place.category} ${place.address} ${typeWords}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
  return { count: matches.length, businesses: matches.slice(0, limit) };
}

function proposal(place, args) {
  const note = typeof args.note === "string" ? args.note.trim().slice(0, 450) : "";
  const idea = typeof args.idea === "string" && args.idea.trim()
    ? args.idea.trim().slice(0, 700)
    : place.website
      ? "I could redesign your homepage so visitors can see what you offer, check your hours and get directions in one tap."
      : "I could build a simple one-page site so visitors can see what you offer, check your hours and get directions in one tap.";
  const brief = [
    `${place.name} · ${place.category}`, place.address !== "Address not provided" && place.address,
    `Listing: ${place.mapsUrl}`, place.website ? `Website: ${place.website}` : "No website on this listing. Verify whether a site exists before proposing a new one.",
    place.phone && `Phone: ${place.phone}`, place.hours.length && `Listed hours: ${place.hours.join(", ")}`,
    note && `My observation: ${note}`, `My proposal: ${idea}`,
    "Review the public website from a customer's perspective. Distinguish observed issues from suggestions. Use verified details only.",
  ].filter(Boolean).join("\n");
  const ownerMessage = [
    `Hi ${place.name} team,`,
    note || (place.website ? "I came across your website and had an idea for it." : "I found your local listing and couldn’t see a website linked there. Do you already have one?"),
    idea, "Would you like me to send over a quick mockup?",
  ].join("\n\n");
  return { business: place, brief, ownerMessage, subject: `A website idea for ${place.name}` };
}

function toolResult(value, isError = false) {
  return { content: [{ type: "text", text: JSON.stringify(value, null, 2) }], structuredContent: value, isError };
}

function callTool(name, args) {
  if (name === "search_businesses") return toolResult(search(args));
  if (name === "get_business") {
    const place = places.find((item) => item.id === args.id);
    return place ? toolResult(place) : toolResult({ error: "Business not found." }, true);
  }
  if (name === "create_proposal") {
    const place = places.find((item) => item.id === args.id);
    return place ? toolResult(proposal(place, args)) : toolResult({ error: "Business not found." }, true);
  }
  return toolResult({ error: `Unknown tool: ${name}` }, true);
}

function setupPage(url) {
  const config = JSON.stringify({
    mcpServers: {
      "nearby-agent": { url: `${url.origin}/mcp` },
    },
  }, null, 2);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Nearby agent MCP server</title>
  <style>
    :root { color-scheme: light; font-family: ui-sans-serif, system-ui, sans-serif; }
    body { margin: 0; background: #f8f9f6; color: #142a24; }
    main { max-width: 760px; margin: 0 auto; padding: 56px 24px 72px; }
    .eyebrow { color: #1f5c46; font-size: 13px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
    h1 { margin: 8px 0 12px; font-size: clamp(34px, 7vw, 56px); line-height: 1; letter-spacing: -.04em; }
    p { max-width: 62ch; color: #43554e; line-height: 1.65; }
    .card { margin-top: 28px; border: 1px solid #dce3dd; border-radius: 16px; background: white; padding: 22px; }
    .row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 10px 0; }
    .label { min-width: 88px; color: #5c6b65; font-size: 14px; }
    code, pre { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    code { overflow-wrap: anywhere; }
    pre { overflow-x: auto; margin: 14px 0 0; border-radius: 12px; background: #142a24; color: #f8f9f6; padding: 16px; font-size: 13px; line-height: 1.55; }
    button { min-height: 40px; border: 1px solid #b9c8bd; border-radius: 8px; background: white; color: #0d3b2e; padding: 0 14px; font: inherit; font-size: 14px; font-weight: 650; cursor: pointer; }
    button:hover { background: #e9eee9; }
    a { color: #1f5c46; font-weight: 650; }
    ul { padding-left: 20px; color: #43554e; line-height: 1.8; }
    .status { min-height: 20px; color: #1f5c46; font-size: 13px; }
  </style>
</head>
<body>
  <main>
    <div class="eyebrow">Nearby · MCP server</div>
    <h1>Local business tools for your agent</h1>
    <p>This is a JSON-RPC MCP endpoint. Opening it in a browser does not start a session. Add the URL to an MCP-compatible client and use POST requests.</p>
    <div class="card">
      <div class="row"><span class="label">Endpoint</span><code>${url.origin}/mcp</code><button type="button" onclick="copyValue('${url.origin}/mcp', this)">Copy</button></div>
      <div class="row"><span class="label">Health</span><a href="/health">${url.origin}/health</a></div>
      <div class="row"><span class="label">Tools</span><code>search_businesses · get_business · create_proposal</code></div>
      <p>Client configuration:</p>
      <pre id="config">${config.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</pre>
      <button type="button" onclick="copyValue(document.getElementById('config').innerText, this)">Copy client config</button>
      <div class="status" role="status" aria-live="polite"></div>
    </div>
    <ul>
      <li>Read-only snapshot of 20 bundled Đà Nẵng businesses.</li>
      <li>Search by name, category, address, or website status.</li>
      <li>Inspect a listing and prepare a website proposal with an owner message.</li>
    </ul>
  </main>
  <script>
    async function copyValue(value, button) {
      const status = document.querySelector('.status');
      try {
        await navigator.clipboard.writeText(value);
        button.textContent = 'Copied';
        status.textContent = 'Copied to clipboard.';
      } catch {
        status.textContent = 'Copy failed. Select the value and copy it manually.';
      }
    }
  </script>
</body>
</html>`;
}

export function handleMcp(payload) {
  const one = (request) => {
    if (!request || request.jsonrpc !== "2.0" || typeof request.method !== "string") {
      return { jsonrpc: "2.0", id: request?.id ?? null, error: { code: -32600, message: "Invalid Request" } };
    }
    const notification = !("id" in request) || request.id === undefined;
    const respond = (result) => notification ? null : { jsonrpc: "2.0", id: request.id, result };
    const params = request.params && typeof request.params === "object" ? request.params : {};
    if (request.method === "initialize") {
      return respond({
        protocolVersion: typeof params.protocolVersion === "string" ? params.protocolVersion : "2025-06-18",
        capabilities: { tools: {} },
        serverInfo: { name: "nearby-agent", version: "0.2.0" },
        instructions: "Read-only local business discovery for Đà Nẵng, Vietnam. Search the bundled snapshot, inspect a business, then create a website proposal. Verify all observations before sending a message.",
      });
    }
    if (request.method === "notifications/initialized" || request.method === "notifications/cancelled") return null;
    if (request.method === "ping") return respond({});
    if (request.method === "tools/list") return respond({ tools: TOOLS });
    if (request.method === "tools/call") {
      const args = params.arguments && typeof params.arguments === "object" && !Array.isArray(params.arguments) ? params.arguments : {};
      return respond(callTool(typeof params.name === "string" ? params.name : "", args));
    }
    return notification ? null : { jsonrpc: "2.0", id: request.id, error: { code: -32601, message: "Method not found" } };
  };
  if (Array.isArray(payload)) {
    if (payload.length === 0) return { body: { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } }, status: 400 };
    const results = payload.map(one).filter(Boolean);
    return { body: results.length ? results : null, status: results.length ? 200 : 202 };
  }
  const result = one(payload);
  return { body: result, status: result ? 200 : 202 };
}

const handler = {
  async fetch(request) {
    const url = new URL(request.url);
    const headers = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type, Authorization, Mcp-Session-Id, MCP-Protocol-Version", "Access-Control-Allow-Methods": "POST, OPTIONS" };
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (url.pathname === "/health") return Response.json({ ok: true, name: "nearby-agent", businesses: places.length }, { headers });
    if (url.pathname !== "/mcp") return Response.json({ error: "Not found. MCP endpoint: /mcp" }, { status: 404, headers });
    if (request.method === "GET" && (request.headers.get("accept") || "").includes("text/html")) {
      return new Response(setupPage(url), {
        status: 200,
        headers: { ...headers, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", Vary: "Accept", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'", "X-Content-Type-Options": "nosniff" },
      });
    }
    if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: { ...headers, Allow: "POST, OPTIONS" } });
    if (Number(request.headers.get("content-length") || 0) > 100_000) return Response.json({ error: "Request too large" }, { status: 413, headers });
    let payload;
    try {
      payload = await request.json();
    } catch {
      return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400, headers });
    }
    const result = handleMcp(payload);
    if (result.status === 202) return new Response(null, { status: 202, headers });
    return Response.json(result.body, { status: result.status, headers: { ...headers, "Cache-Control": "no-store" } });
  },
};

export default handler;
