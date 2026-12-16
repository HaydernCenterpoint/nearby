import assert from "node:assert/strict";
import worker, { handleMcp } from "../src/worker.js";

const initialize = handleMcp({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } });
assert.equal(initialize.status, 200);
assert.equal(initialize.body.result.serverInfo.name, "nearby-agent");
assert.equal(initialize.body.result.capabilities.tools !== undefined, true);

const listed = handleMcp({ jsonrpc: "2.0", id: 2, method: "tools/list" });
assert.deepEqual(listed.body.result.tools.map((tool) => tool.name), ["search_businesses", "get_business", "create_proposal"]);

const searched = handleMcp({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "search_businesses", arguments: { query: "coffee", limit: 2 } } });
assert.equal(Boolean(searched.body.result.isError), false);
assert.ok(searched.body.result.structuredContent.businesses.length <= 2);

const found = searched.body.result.structuredContent.businesses[0];
assert.ok(found?.id);
const detail = handleMcp({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "get_business", arguments: { id: found.id } } });
assert.equal(detail.body.result.structuredContent.name, found.name);

const proposal = handleMcp({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "create_proposal", arguments: { id: found.id, note: "Hours were hard to find on mobile." } } });
assert.match(proposal.body.result.structuredContent.brief, /Hours were hard to find/);
assert.match(proposal.body.result.structuredContent.ownerMessage, /Hi /);

const missing = handleMcp({ jsonrpc: "2.0", id: 6, method: "tools/call", params: { name: "get_business", arguments: { id: "missing" } } });
assert.equal(missing.body.result.isError, true);

assert.equal(handleMcp({ jsonrpc: "2.0", method: "notifications/initialized" }).status, 202);
assert.equal(handleMcp({ jsonrpc: "2.0", id: 7, method: "unknown" }).body.error.code, -32601);
const batch = handleMcp([
  { jsonrpc: "2.0", id: 8, method: "ping" },
  { jsonrpc: "2.0", method: "notifications/initialized" },
]);
assert.equal(batch.body.length, 1);

const browserVisit = await worker.fetch(new Request("https://nearby-agent.example/mcp", {
  headers: { Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8" },
}));
assert.equal(browserVisit.status, 200);
assert.match(browserVisit.headers.get("content-type") || "", /^text\/html/);
const page = await browserVisit.text();
assert.match(page, /https:\/\/nearby-agent\.example\/mcp/);
assert.match(page, /search_businesses/);

const eventStream = await worker.fetch(new Request("https://nearby-agent.example/mcp", {
  headers: { Accept: "text/event-stream" },
}));
assert.equal(eventStream.status, 405);
assert.equal(eventStream.headers.get("allow"), "POST, OPTIONS");

const rpc = await worker.fetch(new Request("https://nearby-agent.example/mcp", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ jsonrpc: "2.0", id: 9, method: "ping" }),
}));
assert.equal(rpc.status, 200);
assert.deepEqual((await rpc.json()).result, {});
console.log("Cloudflare agent Worker checks passed.");
