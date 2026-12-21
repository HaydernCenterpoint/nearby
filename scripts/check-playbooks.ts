import assert from "node:assert/strict";
import { PLAYBOOKS, analyzeBusiness, buildAnalysisUrl, matchPlaybook } from "../src/lib/playbooks";

assert.equal(PLAYBOOKS.length, 6);
assert.equal(matchPlaybook("Cafe").id, "coffee");
assert.equal(matchPlaybook("Restaurant").id, "food");
assert.equal(matchPlaybook("Bakery").id, "bakery");
assert.equal(matchPlaybook("Hairdresser").id, "beauty");
assert.equal(matchPlaybook("Convenience").id, "retail");
assert.equal(matchPlaybook("Architect").id, "service");

const analysis = analyzeBusiness({
  name: "Corner Roasters",
  category: "Cafe",
  address: "10 Dean St, London",
  website: null,
  phone: "+44 20 7946 0958",
  email: "hello@cornerroasters.co.uk",
  country: null,
  socials: [{ platform: "Instagram", url: "https://instagram.com/cornerroasters" }],
  hours: ["Mo-Fr 08:00-18:00"],
  chainTagged: false,
});
assert.equal(analysis.scaleEstimate, "micro");
assert.equal(analysis.priorityLevel, "high");
assert.equal(analysis.verification.country, "United Kingdom");
assert.equal(analysis.recommendedScope.name, "Starter Front Door");
assert.equal(analysis.recommendedChannel, "email");
assert.equal(analysis.recommendedRecipient, "hello@cornerroasters.co.uk");
assert.match(analysis.agentBrief, /Corner Roasters/);
assert.match(analysis.outreachBody, /starter front door/i);

const url = buildAnalysisUrl("https://nearby.wilk-6dc.workers.dev", {
  name: "Corner Roasters",
  category: "Cafe",
  address: "10 Dean St, London",
  website: null,
  phone: "+44 20 7946 0958",
  email: null,
  country: "GB",
});
assert.ok(url.startsWith("https://nearby.wilk-6dc.workers.dev/analyze?"));
assert.ok(url.includes("name=Corner+Roasters"));
console.log("Playbook library and business analysis checks passed.");

