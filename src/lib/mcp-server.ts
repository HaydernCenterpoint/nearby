import daNang from "./da-nang.json";
import { DEMO_LANGUAGES, isDemoLanguage } from "./demo-copy";
import { generateBusinessDemo } from "./demo-store";
import { findArea, isPosition, nearbyBusinesses, openPlace } from "./open-places";
import { normalizePlace } from "./place-input";
import { businessType, compareLocalPlaces, DEFAULT_CENTER, recommendPlaces, searchRadius, verifyBusiness, type Place, type PlaceCategory } from "./places";
import { initialDraft, ownerMessage, projectBrief } from "./proposal";
import { consumeRateLimit } from "./rate-limit";
import { isSafePublicUrl, researchBusiness } from "./research";
import { createSubmission, listPublicSubmissions } from "./submission-store";
import { submissionToPlace } from "./submissions";

const CHANNELS = new Set(["email", "contact_page", "phone", "social", "in_person"]);

function appOrigin(): string {
  return new URL(process.env.BETTER_AUTH_URL || "http://localhost:3000").origin;
}

function attributedValues(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const record = item as { value?: unknown; url?: unknown };
    const val = typeof record.value === "string" ? record.value : typeof record.url === "string" ? record.url : "";
    return val.trim() ? [val.trim().slice(0, 300)] : [];
  }).slice(0, 5);
}

export const AGENT_TOOLS = [
  {
    name: "recommend_businesses",
    description: "Rank the best small, independent local businesses around an area or coordinates to contact first. Scores missing websites, independence, reachable contact details, listed hours, and distance.",
    inputSchema: {
      type: "object",
      properties: {
        area: { type: "string", description: "City or neighborhood name." },
        lat: { type: "number", description: "Optional latitude near the user." },
        lng: { type: "number", description: "Optional longitude near the user." },
        radius: { type: "integer", description: "Search radius in meters (1000, 3000, 5000, or 10000). Default 3000." },
        category: { type: "string", enum: ["all", "coffee", "food", "bakery", "beauty"], description: "Optional business type filter." },
        limit: { type: "integer", minimum: 1, maximum: 15, description: "Maximum picks, default 5." },
      },
    },
  },
  {
    name: "search_businesses",
    description: "Search nearby businesses by name, category, address or website status. Returns public business details for review.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Name, category or address words." },
        category: { type: "string", enum: ["all", "coffee", "food", "bakery", "beauty"], description: "Optional business type filter." },
        website: { type: "string", enum: ["any", "listed", "missing"], description: "Filter by whether a website is listed." },
        limit: { type: "integer", minimum: 1, maximum: 50, description: "Maximum results, default 10." },
      },
    },
  },
  {
    name: "get_business",
    description: "Get full public details for one business by its listing id.",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
  },
  {
    name: "research_business",
    description: "Inspect a business's public website and contact page to discover emails, phone numbers, social profile links (Facebook, Instagram, X, TikTok, LinkedIn, YouTube, Zalo), key headings, and the best outreach channel with source URLs. Pass either a listing id or a name + website URL.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Optional listing id." },
        name: { type: "string", description: "Business name when researching a website URL directly." },
        website: { type: "string", description: "Public http/https website URL to inspect." },
      },
    },
  },
  {
    name: "create_proposal",
    description: "Create a website review brief and a personalized message to the owner for a business. Include only observations the user has verified.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Business listing id." },
        note: { type: "string", description: "Optional verified observation about the current site or listing." },
        idea: { type: "string", description: "Optional proposed improvement." },
      },
      required: ["id"],
    },
  },
  {
    name: "generate_demo",
    description: "Generate a speculative one-page website preview for a business under the token owner's quota (3 per minute, 10 per day by default). Pass a known listing id or full business fields with coordinates.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Optional listing id." },
        name: { type: "string", description: "Business name when not using a known id." },
        category: { type: "string", description: "Business category." },
        address: { type: "string", description: "Business address." },
        lat: { type: "number", description: "Latitude." },
        lng: { type: "number", description: "Longitude." },
        website: { type: "string", description: "Listed website URL if any." },
        phone: { type: "string", description: "Listed phone number if any." },
        note: { type: "string", description: "Optional verified observation about the business or site." },
        language: { type: "string", enum: [...DEMO_LANGUAGES], description: "Language for the demo and email draft, default 'en'." },
      },
    },
  },
  {
    name: "draft_outreach",
    description: "Combine a business listing, optional research_business report, and optional demo link into an owner outreach draft with subject, body, best channel, and recipient. Never sends messages automatically.",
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
        demoId: { type: "string", description: "Optional id returned by generate_demo." },
        demoUrl: { type: "string", description: "Optional public demo URL to include." },
        report: { type: "object", description: "Optional report object returned by research_business." },
      },
    },
  },
  {
    name: "submit_business",
    description: "Add a missing local business on behalf of the token owner. Requires a name, category and coordinates. Duplicate name and location are rejected.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string" }, category: { type: "string" }, address: { type: "string" },
        lat: { type: "number" }, lng: { type: "number" }, website: { type: "string" }, phone: { type: "string" },
      },
      required: ["name", "category", "lat", "lng"],
    },
  },
] as const;

type RpcRequest = { jsonrpc?: unknown; id?: unknown; method?: unknown; params?: unknown };
type ToolResult = { content: { type: "text"; text: string }[]; structuredContent?: unknown; isError?: boolean };

async function allBusinesses(): Promise<Place[]> {
  const community = (await listPublicSubmissions()).map(submissionToPlace);
  const sample = daNang.map(openPlace).filter((place): place is Place => place !== null);
  return [...community, ...sample].sort((a, b) => compareLocalPlaces(a, b, DEFAULT_CENTER));
}

function jsonTool(value: unknown, isError = false): ToolResult {
  return { content: [{ type: "text", text: JSON.stringify(value, null, 2) }], structuredContent: value, isError };
}

async function search(args: Record<string, unknown>) {
  const query = typeof args.query === "string" ? args.query.trim().toLowerCase() : "";
  const words = query.split(/\s+/).filter(Boolean);
  const category = typeof args.category === "string" ? args.category : "all";
  const website = typeof args.website === "string" ? args.website : "any";
  const rawLimit = typeof args.limit === "number" ? args.limit : 10;
  const limit = Math.min(50, Math.max(1, Math.floor(Number.isFinite(rawLimit) ? rawLimit : 10)));
  const places = (await allBusinesses()).filter((place) => {
    if (website === "listed" && !place.website) return false;
    if (website === "missing" && place.website) return false;
    if (category !== "all" && businessType(place.category) !== (category as PlaceCategory)) return false;
    const type = businessType(place.category);
    const typeWords = type === "coffee" ? "coffee cafe" : type === "food" ? "food restaurant" : type === "bakery" ? "bakery bread" : type === "beauty" ? "beauty salon" : "";
    const text = `${place.name} ${place.category} ${place.address} ${typeWords}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
  return { count: places.length, businesses: places.slice(0, limit) };
}

async function callTool(name: string, args: Record<string, unknown>, userId: string): Promise<ToolResult> {
  if (name === "recommend_businesses") {
    const area = typeof args.area === "string" ? args.area.trim().slice(0, 100) : "";
    const center = isPosition(args) ? { lat: args.lat, lng: args.lng } : null;
    const rawLimit = typeof args.limit === "number" ? args.limit : 5;
    const limit = Math.min(15, Math.max(1, Math.floor(Number.isFinite(rawLimit) ? rawLimit : 5)));
    const category = typeof args.category === "string" ? args.category : "all";
    const byCategory = (items: Place[]) => category === "all" ? items : items.filter((p) => businessType(p.category) === (category as PlaceCategory));
    if (center || area) {
      try {
        const origin = center ?? await findArea(area);
        if (!origin) return jsonTool({ error: `Could not find "${area}". Try adding a city or country.` }, true);
        const radius = searchRadius(args.radius, 3000);
        const result = await nearbyBusinesses(origin, args.category, "", radius);
        const matched = byCategory(result.places);
        return jsonTool({ source: "openstreetmap", center: origin, radius, notice: result.notice, count: matched.length, recommendations: recommendPlaces(matched, origin, limit) });
      } catch {
        return jsonTool({ error: "OpenStreetMap search is busy. Try again in a moment." }, true);
      }
    }
    const all = byCategory(await allBusinesses());
    return jsonTool({ source: "nearby-directory", count: all.length, recommendations: recommendPlaces(all, DEFAULT_CENTER, limit) });
  }
  if (name === "search_businesses") return jsonTool(await search(args));
  if (name === "get_business") {
    const id = typeof args.id === "string" ? args.id : "";
    const place = (await allBusinesses()).find((item) => item.id === id);
    return place ? jsonTool({ ...place, verification: verifyBusiness(place) }) : jsonTool({ error: "Business not found." }, true);
  }
  if (name === "research_business") {
    const limit = await consumeRateLimit({ bucket: "research", key: userId, limit: 20, windowMs: 86_400_000 });
    if (!limit.allowed) return jsonTool({ error: "Daily research limit (20) reached. Try again later." }, true);
    const id = typeof args.id === "string" ? args.id : "";
    const listed = id ? (await allBusinesses()).find((item) => item.id === id) ?? null : null;
    const target = listed ?? (typeof args.name === "string" && args.name.trim()
      ? {
          name: args.name.trim().slice(0, 120),
          category: "Local business",
          website: typeof args.website === "string" ? args.website.trim().slice(0, 500) : null,
          phone: null,
          email: null,
          mapsUrl: typeof args.website === "string" ? args.website.trim().slice(0, 500) : "https://nearby.wilk-6dc.workers.dev/map",
        }
      : null);
    if (!target) return jsonTool({ error: "Provide a known listing id or a business name." }, true);
    return jsonTool(await researchBusiness(target));
  }
  if (name === "create_proposal") {
    const id = typeof args.id === "string" ? args.id : "";
    const place = (await allBusinesses()).find((item) => item.id === id);
    if (!place) return jsonTool({ error: "Business not found." }, true);
    const draft = initialDraft(place);
    if (typeof args.note === "string") draft.note = args.note.trim().slice(0, 450);
    if (typeof args.idea === "string" && args.idea.trim()) draft.idea = args.idea.trim().slice(0, 700);
    return jsonTool({
      business: place, brief: projectBrief(place, draft), ownerMessage: ownerMessage(place, draft), subject: `A website idea for ${place.name}`,
    });
  }
  if (name === "generate_demo") {
    const id = typeof args.id === "string" ? args.id : "";
    const listed = id ? (await allBusinesses()).find((item) => item.id === id) ?? null : null;
    const place = listed ?? normalizePlace(args);
    if (!place) return jsonTool({ error: "Provide a known listing id or valid business details with coordinates." }, true);
    const language = isDemoLanguage(args.language) ? args.language : "en";
    const result = await generateBusinessDemo(place, userId, args.note, language);
    if (!result.ok) {
      return jsonTool(
        { error: result.error, ...(result.retryAfterSeconds ? { retryAfterSeconds: result.retryAfterSeconds } : {}) },
        true,
      );
    }
    return jsonTool({
      demo: result.demo,
      previewUrl: `${appOrigin()}/demo/${result.demo.id}`,
      emailSubject: result.demo.demo.emailSubject,
      emailBody: result.demo.demo.emailBody,
    });
  }
  if (name === "draft_outreach") {
    const id = typeof args.id === "string" ? args.id : "";
    const listed = id ? (await allBusinesses()).find((item) => item.id === id) ?? null : null;
    const place: Place | null = listed ?? (typeof args.name === "string" && args.name.trim()
      ? {
          id: "draft",
          name: args.name.trim().slice(0, 120),
          category: typeof args.category === "string" && args.category.trim() ? args.category.trim().slice(0, 80) : "Local business",
          address: typeof args.address === "string" && args.address.trim() ? args.address.trim().slice(0, 200) : "Address not provided",
          lat: 0,
          lng: 0,
          website: typeof args.website === "string" && isSafePublicUrl(args.website.trim()) ? args.website.trim() : null,
          phone: typeof args.phone === "string" && args.phone.trim() ? args.phone.trim().slice(0, 60) : null,
          email: typeof args.email === "string" && /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(args.email.trim()) ? args.email.trim() : null,
          hours: [],
          openNow: null,
          rating: null,
          reviewCount: null,
          photoName: null,
          mapsUrl: `${appOrigin()}/map`,
        }
      : null);
    if (!place) return jsonTool({ error: "Provide a known listing id or a business name." }, true);

    const draft = initialDraft(place);
    if (typeof args.note === "string") draft.note = args.note.trim().slice(0, 450);
    if (typeof args.idea === "string" && args.idea.trim()) draft.idea = args.idea.trim().slice(0, 700);

    const rawDemoId = typeof args.demoId === "string" && /^[A-Za-z0-9_-]{8,40}$/.test(args.demoId.trim()) ? args.demoId.trim() : "";
    const rawDemoUrl = typeof args.demoUrl === "string" ? args.demoUrl.trim() : "";
    const safeDemoUrl = rawDemoId
      ? `${appOrigin()}/demo/${rawDemoId}`
      : rawDemoUrl.startsWith(`${appOrigin()}/demo/`) || isSafePublicUrl(rawDemoUrl)
        ? rawDemoUrl
        : null;

    const report = args.report && typeof args.report === "object" && !Array.isArray(args.report) ? args.report as Record<string, unknown> : null;
    const emails = [...new Set([...attributedValues(report?.emails), ...(place.email ? [place.email] : [])])];
    const contactPages = attributedValues(report?.contactPages);
    const phones = [...new Set([...attributedValues(report?.phones), ...(place.phone ? [place.phone] : [])])];
    const socials = [...new Set([...attributedValues(report?.socials), ...(place.socials?.map((item) => item.url) ?? [])])];
    const reportedChannel = typeof report?.recommendedChannel === "string" && CHANNELS.has(report.recommendedChannel) ? report.recommendedChannel : null;
    const reportedTarget = typeof report?.recommendedTarget === "string" && report.recommendedTarget.trim() ? report.recommendedTarget.trim().slice(0, 300) : null;

    const channel = reportedChannel
      ?? (emails[0] ? "email" : contactPages[0] ? "contact_page" : phones[0] ? "phone" : socials[0] ? "social" : "in_person");
    const recipient = reportedTarget
      ?? (channel === "email" ? emails[0] : channel === "contact_page" ? contactPages[0] : channel === "phone" ? phones[0] : channel === "social" ? socials[0] : null)
      ?? null;
    const baseBody = ownerMessage(place, draft);
    const body = safeDemoUrl ? `${baseBody}\n\nPreview link: ${safeDemoUrl}` : baseBody;

    return jsonTool({
      channel,
      recipient,
      subject: `A website idea for ${place.name}`,
      body,
      alternatives: { emails, contactPages, phones, socials },
      note: "Nearby never sends messages automatically. Review this draft and send it from your own client.",
    });
  }
  if (name === "submit_business") {
    const result = await createSubmission(userId, args);
    if (!result.ok) return jsonTool({ error: result.error }, true);
    return jsonTool({ submission: result.submission, business: submissionToPlace(result.submission) });
  }
  return jsonTool({ error: `Unknown tool: ${name}` }, true);
}

async function handleOne(request: RpcRequest, userId: string): Promise<{ response?: unknown; notification?: boolean }> {
  if (!request || typeof request !== "object" || request.jsonrpc !== "2.0" || typeof request.method !== "string") {
    return { response: { jsonrpc: "2.0", id: request?.id ?? null, error: { code: -32600, message: "Invalid Request" } } };
  }
  const isNotification = !("id" in request) || request.id === undefined;
  const respond = (result: unknown) => isNotification ? { notification: true } : { response: { jsonrpc: "2.0", id: request.id, result } };
  const params = request.params && typeof request.params === "object" ? request.params as Record<string, unknown> : {};
  if (request.method === "initialize") {
    return respond({
      protocolVersion: typeof params.protocolVersion === "string" ? params.protocolVersion : "2025-06-18",
      capabilities: { tools: {} },
      serverInfo: { name: "nearby", version: "1.0.0" },
      instructions: "Recommended workflow: recommend_businesses (or search_businesses), research_business, create_proposal, generate_demo, then draft_outreach. Use submit_business to add a missing listing. Verify observations before contacting an owner; Nearby never sends messages automatically.",
    });
  }
  if (request.method === "notifications/initialized" || request.method === "notifications/cancelled") return { notification: true };
  if (request.method === "ping") return respond({});
  if (request.method === "tools/list") return respond({ tools: AGENT_TOOLS });
  if (request.method === "tools/call") {
    const name = typeof params.name === "string" ? params.name : "";
    const args = params.arguments && typeof params.arguments === "object" && !Array.isArray(params.arguments) ? params.arguments as Record<string, unknown> : {};
    return respond(await callTool(name, args, userId));
  }
  if (isNotification) return { notification: true };
  return { response: { jsonrpc: "2.0", id: request.id, error: { code: -32601, message: "Method not found" } } };
}

export async function handleMcpPayload(payload: unknown, userId: string): Promise<{ body: unknown | null; status: number }> {
  if (Array.isArray(payload)) {
    if (payload.length === 0) return { body: { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } }, status: 400 };
    const results = (await Promise.all(payload.map((item) => handleOne(item as RpcRequest, userId)))).map((item) => item.response).filter(Boolean);
    return { body: results.length ? results : null, status: results.length ? 200 : 202 };
  }
  const result = await handleOne(payload as RpcRequest, userId);
  return { body: result.response ?? null, status: result.response ? 200 : 202 };
}
