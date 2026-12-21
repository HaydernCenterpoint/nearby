import { NextResponse } from "next/server";
import daNang from "@/lib/da-nang.json";
import { findArea, isPosition, nearbyBusinesses, openPlace } from "@/lib/open-places";
import { businessType, compareLocalPlaces, DEFAULT_CENTER, recommendPlaces, searchRadius, verifyBusiness, type Place, type PlaceCategory } from "@/lib/places";
import { PLAYBOOKS, analyzeBusiness, buildAnalysisUrl, type PlaybookId } from "@/lib/playbooks";
import { initialDraft, ownerMessage, projectBrief } from "@/lib/proposal";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit";
import { isSafePublicUrl, researchBusiness } from "@/lib/research";
import { listPublicSubmissions } from "@/lib/submission-store";
import { submissionToPlace } from "@/lib/submissions";

const CHANNELS = new Set(["email", "contact_page", "phone", "social", "in_person"]);

function attributedValues(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const record = item as { value?: unknown; url?: unknown };
    const val = typeof record.value === "string" ? record.value : typeof record.url === "string" ? record.url : "";
    return val.trim() ? [val.trim().slice(0, 300)] : [];
  }).slice(0, 5);
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Mcp-Session-Id, MCP-Protocol-Version",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const PUBLIC_TOOLS = [
  {
    name: "list_playbooks",
    description: "Return the Nearby Small-Business Growth Library — 6 AI-era playbooks covering scale, gaps, AI opportunities, local ad angles, website blueprints, scope tiers, and owner discovery questions.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "analyze_business",
    description: "Open a structured business analysis combining listing verification, heuristic scale estimate, matched AI-era growth playbook, live website scan (optional), recommended scope, build brief, outreach draft, and a direct web Analysis Workspace URL.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Optional listing id." },
        name: { type: "string", description: "Business name when analyzing directly." },
        category: { type: "string", description: "Business category." },
        address: { type: "string", description: "Business address." },
        website: { type: "string", description: "Public http/https website URL." },
        phone: { type: "string", description: "Listed phone number." },
        email: { type: "string", description: "Listed email address." },
        country: { type: "string", description: "Optional country." },
        playbook: { type: "string", enum: ["coffee", "food", "bakery", "beauty", "retail", "service"], description: "Optional playbook override." },
        scanWebsite: { type: "boolean", description: "If true and a website is provided, runs a live SSRF-safe scan." },
      },
    },
  },
  {
    name: "recommend_businesses",
    description: "Rank the best small, independent local businesses around an area or coordinates to contact first. Scores missing websites, independence, reachable contact details, listed hours, and distance. No sign-in required.",
    inputSchema: {
      type: "object",
      properties: {
        area: { type: "string", description: "City or neighborhood name (e.g. 'Shoreditch, London' or 'Kreuzberg, Berlin')." },
        lat: { type: "number", description: "Optional latitude near the user." },
        lng: { type: "number", description: "Optional longitude near the user." },
        radius: { type: "integer", description: "Search radius in meters (1000, 3000, 5000, or 10000). Default 3000." },
        category: { type: "string", enum: ["all", "coffee", "food", "bakery", "beauty"], description: "Optional business type filter." },
        contact: { type: "string", enum: ["any", "email", "phone", "ready"], description: "Optional contact readiness filter." },
        country: { type: "string", description: "Optional country name filter (e.g. 'United Kingdom', 'Vietnam')." },
        limit: { type: "integer", minimum: 1, maximum: 15, description: "How many top picks to return, default 5." },
      },
    },
  },
  {
    name: "find_businesses",
    description: "Find local businesses near a city/neighborhood name or coordinates using live OpenStreetMap data, plus community submissions and the Đà Nẵng sample set. Public and read-only.",
    inputSchema: {
      type: "object",
      properties: {
        area: { type: "string", description: "City or neighborhood name (e.g. 'Berlin Kreuzberg' or 'Da Nang, Vietnam'). Uses live OpenStreetMap geocoding." },
        lat: { type: "number", description: "Optional latitude if searching by coordinates." },
        lng: { type: "number", description: "Optional longitude if searching by coordinates." },
        radius: { type: "integer", description: "Search radius in meters (1000, 3000, 5000, or 10000). Default 1000." },
        query: { type: "string", description: "Filter by business name, category, or address words." },
        category: { type: "string", enum: ["all", "coffee", "food", "bakery", "beauty"], description: "Optional business type filter." },
        website: { type: "string", enum: ["any", "listed", "missing"], description: "Filter by whether a website is listed." },
        contact: { type: "string", enum: ["any", "email", "phone", "ready"], description: "Filter by valid email, valid phone, or contact-ready listings." },
        country: { type: "string", description: "Optional country name filter." },
        limit: { type: "integer", minimum: 1, maximum: 50, description: "Maximum results, default 15." },
      },
    },
  },
  {
    name: "get_business",
    description: "Get full public details for a community or bundled business listing by its id.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string", description: "Listing id from find_businesses." } },
      required: ["id"],
    },
  },
  {
    name: "research_business",
    description: "Inspect a business public website and contact page to discover verified emails, phone numbers, social links, headings, and the best outreach channel with source URLs. No sign-in required (rate limited per IP).",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Optional listing id." },
        name: { type: "string", description: "Business name when researching a website URL directly." },
        website: { type: "string", description: "Public http/https website URL to inspect." },
        phone: { type: "string", description: "Optional listed phone." },
        email: { type: "string", description: "Optional listed email." },
      },
    },
  },
  {
    name: "create_proposal",
    description: "Create a website review brief and respectful outreach draft for a local business. Pass either an existing listing id or business details returned by find_businesses.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Optional listing id for community/bundled listings." },
        name: { type: "string", description: "Business name (if id is not in the bundled set)." },
        category: { type: "string", description: "Business category." },
        address: { type: "string", description: "Business address." },
        website: { type: "string", description: "Listed website URL if any." },
        phone: { type: "string", description: "Listed phone number if any." },
        note: { type: "string", description: "Optional verified observation about the website or listing." },
        idea: { type: "string", description: "Optional proposed improvement." },
      },
    },
  },
  {
    name: "draft_outreach",
    description: "Combine a business listing, optional research_business report, and optional demo link into a ready-to-send subject, body, best channel, and recipient. Never sends emails automatically.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Optional listing id." },
        name: { type: "string", description: "Business name when not using a known id." },
        category: { type: "string", description: "Business category." },
        address: { type: "string", description: "Business address." },
        website: { type: "string", description: "Listed website URL if any." },
        phone: { type: "string", description: "Listed phone number if any." },
        email: { type: "string", description: "Known owner/business email if any." },
        note: { type: "string", description: "Optional verified observation." },
        idea: { type: "string", description: "Optional proposed improvement." },
        demoUrl: { type: "string", description: "Optional public preview URL." },
        report: { type: "object", description: "Optional report object from research_business." },
      },
    },
  },
] as const;

const PUBLIC_PROMPTS = [
  {
    name: "find_best_clients",
    description: "Find and rank the best small local businesses around you to approach, and draft a respectful outreach proposal for the top pick.",
    arguments: [
      { name: "area", description: "City or neighborhood near you (optional).", required: false },
      { name: "category", description: "Business type: all, coffee, food, bakery, or beauty (optional).", required: false },
    ],
  },
] as const;

type RpcRequest = { jsonrpc?: unknown; id?: unknown; method?: unknown; params?: unknown };
type ToolResult = { content: { type: "text"; text: string }[]; structuredContent?: unknown; isError?: boolean };

function jsonTool(value: unknown, isError = false): ToolResult {
  return { content: [{ type: "text", text: JSON.stringify(value, null, 2) }], structuredContent: value, isError };
}

async function knownBusinesses(): Promise<Place[]> {
  const community = (await listPublicSubmissions()).map(submissionToPlace);
  const sample = daNang.map(openPlace).filter((place): place is Place => place !== null);
  return [...community, ...sample].sort((a, b) => compareLocalPlaces(a, b, DEFAULT_CENTER));
}

function filterPlaces(places: Place[], args: Record<string, unknown>): Place[] {
  const query = typeof args.query === "string" ? args.query.trim().toLowerCase() : "";
  const words = query.split(/\s+/).filter(Boolean);
  const category = typeof args.category === "string" ? args.category : "all";
  const website = args.website === "listed" || args.website === "missing" ? args.website : "any";
  const contact = args.contact === "email" || args.contact === "phone" || args.contact === "ready" ? args.contact : "any";
  const countryFilter = typeof args.country === "string" ? args.country.trim().toLowerCase() : "";
  return places.filter((place) => {
    if (website === "listed" && !place.website) return false;
    if (website === "missing" && place.website) return false;
    if (contact !== "any" || countryFilter) {
      const profile = verifyBusiness(place);
      if (contact === "email" && !profile.emailValid) return false;
      if (contact === "phone" && !profile.phoneValid) return false;
      if (contact === "ready" && profile.readiness !== "ready") return false;
      if (countryFilter && !profile.country?.toLowerCase().includes(countryFilter)) return false;
    }
    if (category !== "all" && businessType(place.category) !== (category as PlaceCategory)) return false;
    if (!words.length) return true;
    const type = businessType(place.category);
    const typeWords = type === "coffee" ? "coffee cafe" : type === "food" ? "food restaurant" : type === "bakery" ? "bakery bread" : type === "beauty" ? "beauty salon" : "";
    const text = `${place.name} ${place.category} ${place.address} ${typeWords}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

async function findBusinesses(args: Record<string, unknown>) {
  const rawLimit = typeof args.limit === "number" ? args.limit : 15;
  const limit = Math.min(50, Math.max(1, Math.floor(Number.isFinite(rawLimit) ? rawLimit : 15)));
  const area = typeof args.area === "string" ? args.area.trim().slice(0, 100) : "";
  const center = isPosition(args) ? { lat: args.lat, lng: args.lng } : null;
  const query = typeof args.query === "string" ? args.query.trim().slice(0, 100) : "";

  if (center || area) {
    const origin = center ?? await findArea(area);
    if (!origin) return { error: `Could not find "${area}". Try adding a city or country.` };
    const radius = searchRadius(args.radius, 1000);
    const result = await nearbyBusinesses(origin, args.category, query, radius);
    const matched = filterPlaces(result.places, args).sort((a, b) => compareLocalPlaces(a, b, origin));
    return { source: "openstreetmap", center: origin, radius, notice: result.notice, count: matched.length, businesses: matched.slice(0, limit) };
  }

  const all = await knownBusinesses();
  const matched = filterPlaces(all, args);
  return { source: "nearby-directory", notice: "Tip: pass an area or lat/lng to search live OpenStreetMap listings anywhere in the world.", count: matched.length, businesses: matched.slice(0, limit) };
}

function buildPlaceFromArgs(args: Record<string, unknown>): Place | null {
  const name = typeof args.name === "string" ? args.name.trim().slice(0, 120) : "";
  if (name.length < 2) return null;
  const website = typeof args.website === "string" && /^https?:\/\//i.test(args.website.trim()) ? args.website.trim().slice(0, 500) : null;
  return {
    id: typeof args.id === "string" && args.id.trim() ? args.id.trim().slice(0, 120) : `custom-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 50)}`,
    name,
    category: typeof args.category === "string" && args.category.trim() ? args.category.trim().slice(0, 60) : "Local business",
    address: typeof args.address === "string" && args.address.trim() ? args.address.trim().slice(0, 220) : "Address not provided",
    lat: typeof args.lat === "number" && Number.isFinite(args.lat) ? args.lat : 0,
    lng: typeof args.lng === "number" && Number.isFinite(args.lng) ? args.lng : 0,
    rating: null,
    reviewCount: null,
    website,
    phone: typeof args.phone === "string" && args.phone.trim() ? args.phone.trim().slice(0, 40) : null,
    mapsUrl: website || "https://nearby.wilk-6dc.workers.dev/map",
    hours: [],
    openNow: null,
    photoName: null,
  };
}

async function callPublicTool(name: string, args: Record<string, unknown>, ip: string): Promise<ToolResult> {
  if (name === "list_playbooks") {
    return jsonTool({ count: PLAYBOOKS.length, libraryUrl: "https://nearby.wilk-6dc.workers.dev/library", playbooks: PLAYBOOKS });
  }
  if (name === "analyze_business") {
    const id = typeof args.id === "string" ? args.id : "";
    const found = id ? (await knownBusinesses()).find((item) => item.id === id) ?? null : null;
    const place = found ?? buildPlaceFromArgs(args);
    if (!place) return jsonTool({ error: "Provide a known listing id or at least a business name." }, true);
    if (typeof args.email === "string" && /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(args.email.trim())) place.email = args.email.trim();
    if (typeof args.country === "string" && args.country.trim()) place.country = args.country.trim().slice(0, 60);
    let report = null;
    if (args.scanWebsite === true && place.website) {
      const limit = await consumeRateLimit({ bucket: "research_ip", key: ip, limit: 20, windowMs: 3_600_000 });
      if (limit.allowed) {
        report = await researchBusiness(place).catch(() => null);
      }
    }
    const override = typeof args.playbook === "string" && ["coffee", "food", "bakery", "beauty", "retail", "service"].includes(args.playbook)
      ? args.playbook as PlaybookId
      : undefined;
    const origin = new URL(process.env.BETTER_AUTH_URL || "https://nearby.wilk-6dc.workers.dev").origin;
    const analysis = analyzeBusiness(place, report, override);
    const analysisUrl = buildAnalysisUrl(origin, { ...place, email: analysis.recommendedChannel === "email" ? analysis.recommendedRecipient : place.email });
    return jsonTool({ analysisUrl, analysis, research: report });
  }
  if (name === "recommend_businesses") {
    try {
      const area = typeof args.area === "string" ? args.area.trim().slice(0, 100) : "";
      const center = isPosition(args) ? { lat: args.lat, lng: args.lng } : null;
      const rawLimit = typeof args.limit === "number" ? args.limit : 5;
      const limit = Math.min(15, Math.max(1, Math.floor(Number.isFinite(rawLimit) ? rawLimit : 5)));
      if (center || area) {
        const origin = center ?? await findArea(area);
        if (!origin) return jsonTool({ error: `Could not find "${area}". Try adding a city or country.` }, true);
        const radius = searchRadius(args.radius, 3000);
        const result = await nearbyBusinesses(origin, args.category, "", radius);
        const matched = filterPlaces(result.places, args);
        const recommendations = recommendPlaces(matched, origin, limit);
        return jsonTool({ source: "openstreetmap", center: origin, radius, notice: result.notice, count: matched.length, recommendations });
      }
      const all = filterPlaces(await knownBusinesses(), args);
      const recommendations = recommendPlaces(all, DEFAULT_CENTER, limit);
      return jsonTool({
        source: "nearby-directory",
        notice: "Pass your area or lat/lng coordinates to rank live small businesses around you.",
        count: all.length,
        recommendations,
      });
    } catch {
      return jsonTool({ error: "OpenStreetMap search is busy. Try again in a moment." }, true);
    }
  }
  if (name === "find_businesses") {
    try {
      const result = await findBusinesses(args);
      if ("error" in result) return jsonTool(result, true);
      return jsonTool({ ...result, businesses: result.businesses.map((b) => ({ ...b, verification: verifyBusiness(b) })) });
    } catch {
      return jsonTool({ error: "OpenStreetMap search is busy. Try again in a moment." }, true);
    }
  }
  if (name === "get_business") {
    const id = typeof args.id === "string" ? args.id : "";
    const place = (await knownBusinesses()).find((item) => item.id === id);
    return place ? jsonTool({ ...place, verification: verifyBusiness(place) }) : jsonTool({ error: "Business not found in community or bundled listings." }, true);
  }
  if (name === "research_business") {
    const limit = await consumeRateLimit({ bucket: "research_ip", key: ip, limit: 20, windowMs: 3_600_000 });
    if (!limit.allowed) return jsonTool({ error: "Rate limit reached (20 website lookups per hour). Try again later." }, true);
    const id = typeof args.id === "string" ? args.id : "";
    const listed = id ? (await knownBusinesses()).find((item) => item.id === id) ?? null : null;
    const target = listed ?? (typeof args.name === "string" && args.name.trim()
      ? {
          name: args.name.trim().slice(0, 120),
          category: "Local business",
          website: typeof args.website === "string" ? args.website.trim().slice(0, 500) : null,
          phone: typeof args.phone === "string" ? args.phone.trim().slice(0, 40) : null,
          email: typeof args.email === "string" && /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(args.email.trim()) ? args.email.trim() : null,
          mapsUrl: typeof args.website === "string" && isSafePublicUrl(args.website.trim()) ? args.website.trim() : "https://nearby.wilk-6dc.workers.dev/map",
        }
      : null);
    if (!target) return jsonTool({ error: "Provide a known listing id or a business name." }, true);
    return jsonTool(await researchBusiness(target));
  }
  if (name === "create_proposal") {
    const id = typeof args.id === "string" ? args.id : "";
    const found = id ? (await knownBusinesses()).find((item) => item.id === id) ?? null : null;
    const place = found ?? buildPlaceFromArgs(args);
    if (!place) return jsonTool({ error: "Provide a known listing id or at least a business name." }, true);
    const draft = initialDraft(place);
    if (typeof args.note === "string") draft.note = args.note.trim().slice(0, 450);
    if (typeof args.idea === "string" && args.idea.trim()) draft.idea = args.idea.trim().slice(0, 700);
    return jsonTool({
      business: place,
      brief: projectBrief(place, draft),
      ownerMessage: ownerMessage(place, draft),
      subject: `A website idea for ${place.name}`,
    });
  }
  if (name === "draft_outreach") {
    const id = typeof args.id === "string" ? args.id : "";
    const found = id ? (await knownBusinesses()).find((item) => item.id === id) ?? null : null;
    const place = found ?? buildPlaceFromArgs(args);
    if (!place) return jsonTool({ error: "Provide a known listing id or a business name." }, true);
    const draft = initialDraft(place);
    if (typeof args.note === "string") draft.note = args.note.trim().slice(0, 450);
    if (typeof args.idea === "string" && args.idea.trim()) draft.idea = args.idea.trim().slice(0, 700);
    const rawDemoUrl = typeof args.demoUrl === "string" ? args.demoUrl.trim() : "";
    const safeDemoUrl = rawDemoUrl && isSafePublicUrl(rawDemoUrl) ? rawDemoUrl : null;
    const report = args.report && typeof args.report === "object" && !Array.isArray(args.report) ? args.report as Record<string, unknown> : null;
    const extraEmail = typeof args.email === "string" && /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(args.email.trim()) ? [args.email.trim()] : [];
    const emails = [...new Set([...attributedValues(report?.emails), ...(place.email ? [place.email] : []), ...extraEmail])];
    const contactPages = attributedValues(report?.contactPages);
    const phones = [...new Set([...attributedValues(report?.phones), ...(place.phone ? [place.phone] : [])])];
    const socials = [...new Set([...attributedValues(report?.socials), ...(place.socials?.map((item) => item.url) ?? [])])];
    const reportedChannel = typeof report?.recommendedChannel === "string" && CHANNELS.has(report.recommendedChannel) ? report.recommendedChannel : null;
    const reportedTarget = typeof report?.recommendedTarget === "string" && report.recommendedTarget.trim() ? report.recommendedTarget.trim().slice(0, 300) : null;
    const channel = reportedChannel ?? (emails[0] ? "email" : contactPages[0] ? "contact_page" : phones[0] ? "phone" : socials[0] ? "social" : "in_person");
    const recipient = reportedTarget ?? (channel === "email" ? emails[0] : channel === "contact_page" ? contactPages[0] : channel === "phone" ? phones[0] : channel === "social" ? socials[0] : null) ?? null;
    const baseBody = ownerMessage(place, draft);
    const body = safeDemoUrl ? baseBody + "\n\nPreview link: " + safeDemoUrl : baseBody;
    return jsonTool({
      channel,
      recipient,
      subject: "A website idea for " + place.name,
      body,
      verification: verifyBusiness({ ...place, email: emails[0] ?? place.email ?? null, phone: phones[0] ?? place.phone ?? null }),
      alternatives: { emails, contactPages, phones, socials },
      note: "Nearby never sends messages automatically. Review and send from your own client.",
    });
  }
  return jsonTool({ error: `Unknown tool: ${name}` }, true);
}

async function handleOne(request: RpcRequest, ip: string): Promise<{ response?: unknown; notification?: boolean }> {
  if (!request || typeof request !== "object" || request.jsonrpc !== "2.0" || typeof request.method !== "string") {
    return { response: { jsonrpc: "2.0", id: request?.id ?? null, error: { code: -32600, message: "Invalid Request" } } };
  }
  const isNotification = !("id" in request) || request.id === undefined;
  const respond = (result: unknown) => isNotification ? { notification: true } : { response: { jsonrpc: "2.0", id: request.id, result } };
  const params = request.params && typeof request.params === "object" ? request.params as Record<string, unknown> : {};
  if (request.method === "initialize") {
    return respond({
      protocolVersion: typeof params.protocolVersion === "string" ? params.protocolVersion : "2025-06-18",
      capabilities: { tools: {}, prompts: {} },
      serverInfo: { name: "nearby", version: "1.0.0" },
      instructions: "Public no-login Nearby MCP plugin & small-business growth library. Workflow: list_playbooks (load AI-era models), recommend_businesses (rank independent leads), analyze_business (open full scale/AI/ad/scope analysis + web Analysis Workspace URL), research_business (scan public website), create_proposal, then draft_outreach. Never send emails automatically.",
    });
  }
  if (request.method === "notifications/initialized" || request.method === "notifications/cancelled") return { notification: true };
  if (request.method === "ping") return respond({});
  if (request.method === "tools/list") return respond({ tools: PUBLIC_TOOLS });
  if (request.method === "prompts/list") return respond({ prompts: PUBLIC_PROMPTS });
  if (request.method === "prompts/get") {
    const promptName = typeof params.name === "string" ? params.name : "";
    if (promptName !== "find_best_clients") return { response: { jsonrpc: "2.0", id: request.id, error: { code: -32602, message: "Unknown prompt" } } };
    const promptArgs = params.arguments && typeof params.arguments === "object" ? params.arguments as Record<string, unknown> : {};
    const area = typeof promptArgs.area === "string" && promptArgs.area.trim() ? promptArgs.area.trim() : "my area";
    const category = typeof promptArgs.category === "string" && promptArgs.category.trim() ? promptArgs.category.trim() : "all";
    return respond({
      description: "Rank nearby small businesses and draft a proposal for the best match.",
      messages: [{
        role: "user",
        content: {
          type: "text",
          text: `Use recommend_businesses for ${area} (category: ${category}, limit: 5). Summarize why each business is a strong independent prospect, then call create_proposal for the #1 pick.`,
        },
      }],
    });
  }
  if (request.method === "tools/call") {
    const toolName = typeof params.name === "string" ? params.name : "";
    const args = params.arguments && typeof params.arguments === "object" && !Array.isArray(params.arguments) ? params.arguments as Record<string, unknown> : {};
    return respond(await callPublicTool(toolName, args, ip));
  }
  if (isNotification) return { notification: true };
  return { response: { jsonrpc: "2.0", id: request.id, error: { code: -32601, message: "Method not found" } } };
}

function setupHtml(origin: string) {
  const endpoint = `${origin}/mcp`;
  const config = JSON.stringify({ mcpServers: { nearby: { url: endpoint } } }, null, 2)
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nearby MCP server</title><style>
    :root{color-scheme:light;font-family:ui-sans-serif,system-ui,sans-serif}body{margin:0;background:#f8f9f6;color:#142a24}main{max-width:740px;margin:0 auto;padding:56px 24px 72px}
    .k{color:#1f5c46;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}h1{margin:8px 0 12px;font-size:clamp(32px,7vw,52px);line-height:1.02;letter-spacing:-.04em}
    p{color:#43554e;line-height:1.65;max-width:60ch}.card{margin-top:24px;border:1px solid #dce3dd;border-radius:16px;background:#fff;padding:22px}
    code,pre{font-family:ui-monospace,SFMono-Regular,Menlo,monospace}pre{overflow-x:auto;border-radius:12px;background:#142a24;color:#f8f9f6;padding:16px;font-size:13px;line-height:1.55}
    a{color:#1f5c46;font-weight:650}
  </style></head><body><main><div style="display:flex;align-items:center;gap:12px;margin-bottom:14px"><img src="${origin}/nearby-icon.png" alt="Nearby logo" width="44" height="44" style="border-radius:11px"><div class="k">Nearby · No-login AI plugin</div></div><h1>Connect your AI agent</h1><p>Streamable HTTP MCP server for finding, verifying, researching, and drafting outreach for local businesses — no account or API key required.</p><div class="card"><p><strong>Endpoint:</strong> <code>${endpoint}</code></p><p><strong>Tools:</strong> <code>recommend_businesses</code>, <code>find_businesses</code>, <code>get_business</code>, <code>research_business</code>, <code>create_proposal</code>, <code>draft_outreach</code></p><p><strong>Prompt command:</strong> <code>find_best_clients</code> · <a href="/nearby-skill.md">Download SKILL.md</a></p><pre>${config}</pre><p><a href="/connect">Full setup guide for every client →</a> · <a href="/map">Open live map →</a></p></div></main></body></html>`;
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: Request) {
  const origin = new URL(process.env.BETTER_AUTH_URL || request.url).origin;
  if ((request.headers.get("accept") || "").includes("text/html")) {
    return new NextResponse(setupHtml(origin), {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        Vary: "Accept",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'",
      },
    });
  }
  return NextResponse.json({ error: "Use POST with JSON-RPC 2.0 to call MCP tools.", docs: `${origin}/connect` }, { status: 405, headers: { ...CORS_HEADERS, Allow: "GET, POST, OPTIONS" } });
}

export async function POST(request: Request) {
  const ip = clientIp(request);
  const limit = await consumeRateLimit({ bucket: "mcp_public", key: ip, limit: 30, windowMs: 60_000 });
  if (!limit.allowed) {
    return NextResponse.json({ error: "Rate limit reached. Wait a moment and try again." }, { status: 429, headers: { ...CORS_HEADERS, "Retry-After": String(limit.retryAfterSeconds), "Cache-Control": "no-store" } });
  }
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 100_000) return NextResponse.json({ error: "Request too large." }, { status: 413, headers: CORS_HEADERS });
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400, headers: CORS_HEADERS });
  }
  if (Array.isArray(payload)) {
    if (!payload.length) return NextResponse.json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } }, { status: 400, headers: CORS_HEADERS });
    const results = (await Promise.all(payload.map((item) => handleOne(item as RpcRequest, ip)))).map((item) => item.response).filter(Boolean);
    if (!results.length) return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
    return NextResponse.json(results, { headers: { ...CORS_HEADERS, "Cache-Control": "no-store" } });
  }
  const result = await handleOne(payload as RpcRequest, ip);
  if (!result.response) return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
  return NextResponse.json(result.response, { headers: { ...CORS_HEADERS, "Cache-Control": "no-store" } });
}
