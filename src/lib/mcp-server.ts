import daNang from "./da-nang.json";
import { openPlace } from "./open-places";
import { businessType, compareLocalPlaces, DEFAULT_CENTER, type Place, type PlaceCategory } from "./places";
import { initialDraft, ownerMessage, projectBrief } from "./proposal";
import { consumeRateLimit } from "./rate-limit";
import { researchBusiness } from "./research";
import { createSubmission, listPublicSubmissions } from "./submission-store";
import { submissionToPlace } from "./submissions";

export const AGENT_TOOLS = [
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
  if (name === "search_businesses") return jsonTool(await search(args));
  if (name === "get_business") {
    const id = typeof args.id === "string" ? args.id : "";
    const place = (await allBusinesses()).find((item) => item.id === id);
    return place ? jsonTool(place) : jsonTool({ error: "Business not found." }, true);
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
      instructions: "Search local business listings, research public websites for emails and social profiles, prepare a website proposal, or add a missing business. Verify observations before sending a proposal.",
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
