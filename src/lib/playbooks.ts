import { businessType, verifyBusiness, type BusinessVerification, type Place } from "./places";
import type { ResearchReport } from "./research";

export type PlaybookId = "coffee" | "food" | "bakery" | "beauty" | "retail" | "service";

export type ScopeTier = {
  name: string;
  fit: string;
  deliverables: string[];
};

export type BusinessPlaybook = {
  id: PlaybookId;
  label: string;
  typicalScale: string;
  revenueDrivers: string[];
  commonGaps: string[];
  aiOpportunities: string[];
  adAngles: string[];
  websiteBlueprint: string[];
  scopeTiers: ScopeTier[];
  diagnosticQuestions: string[];
};

export const PLAYBOOKS: BusinessPlaybook[] = [
  {
    id: "coffee",
    label: "Coffee, Tea & Cafes",
    typicalScale: "Independent micro or neighborhood shop with repeat walk-in traffic",
    revenueDrivers: ["Daily repeat commuters & remote workers", "Signature drinks & takeaway orders", "Weekend group visits & pastries"],
    commonGaps: ["Menu buried inside image posts or PDFs", "Outdated holiday hours or unclear seating/Wi-Fi info", "Missing structured local schema for AI search answers"],
    aiOpportunities: ["Add LocalBusiness + Menu JSON-LD so AI assistants quote accurate drinks and hours", "Simple mobile FAQ / Wi-Fi / takeaway helper", "Fast drafted responses to Google Maps reviews in the owner's voice"],
    adAngles: ["Morning commute offer within 1 km radius", "Quiet work-friendly corner & seasonal drink launch", "Short vertical video featuring the bar and signature pour"],
    websiteBlueprint: ["Readable mobile menu with categories", "Opening hours, Wi-Fi note & one-tap directions", "Instagram/Zalo/TikTok link & order or call button"],
    scopeTiers: [
      { name: "Starter Front Door", fit: "Shops without a website", deliverables: ["One-page mobile site", "Menu, hours & map pin", "Local SEO & AI schema basics"] },
      { name: "Conversion Refresh", fit: "Shops with outdated or slow sites", deliverables: ["Mobile-first menu redesign", "Direct takeaway/call actions", "Google Maps & social link cleanup"] },
      { name: "AI & Local Growth", fit: "Ready to grow repeat traffic", deliverables: ["Full site + seasonal promo section", "AI-readable FAQ & review workflow", "Local radius ad creative plan"] },
    ],
    diagnosticQuestions: ["Do customers ask for menu or prices on chat before visiting?", "Do you already have an active Facebook, Instagram, or Zalo page?", "Is takeaway or pre-order worth adding right now?"],
  },
  {
    id: "food",
    label: "Restaurants & Dining",
    typicalScale: "Independent single-location kitchen, family eatery, or casual dining room",
    revenueDrivers: ["Evening & weekend table turns", "Group bookings & delivery/takeaway", "High-intent nearby search (“food near me”)"],
    commonGaps: ["PDF menus unreadable on phones", "No clear reservation, phone, or dietary info", "Reliance on high-commission delivery apps only"],
    aiOpportunities: ["Structured dish & hours schema so AI travel/food assistants recommend the restaurant", "Automated reservation/inquiry reply template with hours & location", "Turn guest review themes into menu highlights"],
    adAngles: ["Dinner-time radius ads targeting nearby hotels & offices", "Signature dish carousel with direct directions", "Weekend group table booking prompt"],
    websiteBlueprint: ["Hero with signature cuisine & open hours", "Fast mobile menu & dietary tags", "Reserve/call/directions bar sticky on mobile"],
    scopeTiers: [
      { name: "Starter Menu Site", fit: "No website listed", deliverables: ["Mobile menu page", "Hours, address & one-tap call", "Local SEO metadata"] },
      { name: "Direct Booking Upgrade", fit: "Existing site leaks mobile traffic", deliverables: ["Replace PDF menu with HTML", "Direct table request flow", "Multilingual key info for travelers"] },
      { name: "AI & Local Growth", fit: "Busy spot scaling direct orders", deliverables: ["Site + structured menu schema", "Traveler FAQ & review system", "Local search & social ad plan"] },
    ],
    diagnosticQuestions: ["How many reservations come from chat/phone vs walk-in?", "Do you serve tourists who need English or another language?", "Do you have verified dish photos and current prices?"],
  },
  {
    id: "bakery",
    label: "Bakeries & Pastry Shops",
    typicalScale: "Small neighborhood craft bakery or custom cake maker",
    revenueDrivers: ["Morning fresh-bake drops", "Seasonal gifts & custom cake pre-orders", "Local event & office catering trays"],
    commonGaps: ["Custom cake inquiry steps scattered across DMs", "No clear pickup times or lead-time rules", "Missing catalog of core baked goods"],
    aiOpportunities: ["Guided cake-inquiry intake capturing date, serving count, and flavor before replying", "Schema markup for bakery hours and local pickup", "Seasonal launch calendar captions drafted from real bake schedule"],
    adAngles: ["Fresh-from-the-oven morning local ad", "Holiday & birthday pre-order reminder 2 weeks ahead", "Behind-the-scenes crust/frosting reel"],
    websiteBlueprint: ["Core bakes & seasonal showcase", "Custom order checklist & lead time", "Pickup hours, map pin & direct message button"],
    scopeTiers: [
      { name: "Starter Catalog", fit: "DM-only shops", deliverables: ["One-page bake showcase", "Pickup hours & directions", "Simple order inquiry link"] },
      { name: "Pre-Order Refresh", fit: "Hard to request custom cakes", deliverables: ["Structured cake request guide", "Allergen & lead-time FAQ", "Mobile gallery optimization"] },
      { name: "AI & Local Growth", fit: "Expanding into catering/gifts", deliverables: ["Full storefront + catering sheet", "Intake automation templates", "Seasonal local ad kit"] },
    ],
    diagnosticQuestions: ["What share of sales are custom cakes vs daily counter sales?", "How much advance notice do custom orders need?", "Which messaging app do customers prefer (Zalo, WhatsApp, Instagram)?"],
  },
  {
    id: "beauty",
    label: "Beauty, Salon, Barber & Spa",
    typicalScale: "Owner-operator studio or small team appointment business",
    revenueDrivers: ["Recurring 3–6 week rebooking", "Clear service menu & add-on packages", "Trust from real work & location convenience"],
    commonGaps: ["Booking link takes too many taps or redirects awkwardly", "Service list lacks clear duration/expectations", "No easy way to message or call from mobile"],
    aiOpportunities: ["AI-friendly service & FAQ schema answering prep/duration questions", "Instant booking-confirmation & reminder message templates", "Review follow-up flow encouraging before/after trust signals"],
    adAngles: ["First-visit neighborhood offer within 2–3 km", "Specific high-margin service showcase", "Easy mobile booking callout for busy locals"],
    websiteBlueprint: ["Service categories & transparent pricing slots", "One-tap booking or message button", "Location, parking/access notes & hours"],
    scopeTiers: [
      { name: "Starter Booking Hub", fit: "Social-only studio", deliverables: ["Clean service list page", "Direct booking/message links", "Hours & map directions"] },
      { name: "Mobile Flow Upgrade", fit: "Slow or confusing booking site", deliverables: ["One-tap service-to-booking UX", "FAQ & duration breakdown", "Google Maps profile alignment"] },
      { name: "AI & Local Growth", fit: "Multi-chair team filling off-peak slots", deliverables: ["Full site + LocalBusiness schema", "Reminder & rebooking scripts", "Local radius ad concept kit"] },
    ],
    diagnosticQuestions: ["Do you use a booking tool already or take appointments in DMs?", "Which service fills slow weekday afternoons best?", "Are prices public or quote-based?"],
  },
  {
    id: "retail",
    label: "Local Retail & Specialty Shops",
    typicalScale: "Independent neighborhood storefront, gift shop, bookshop, or convenience store",
    revenueDrivers: ["High-intent local “open now / carries X” searches", "Curated hero items & seasonal gifts", "Repeat local convenience"],
    commonGaps: ["No digital list of categories/brands carried", "Missing parking, phone, or WhatsApp/Zalo stock check", "Invisible to AI shopping assistants answering local queries"],
    aiOpportunities: ["Structured category & FAQ data so AI search surfaces what the shop stocks", "Quick “ask if in stock” message flow", "Seasonal gift-guide landing snippets"],
    adAngles: ["Same-day local pickup instead of waiting for shipping", "Curated weekend find spotlight", "Storefront walkthrough for nearby shoppers"],
    websiteBlueprint: ["What we stock by category", "Quick “check stock” call or chat CTA", "Hours, directions & neighborhood story"],
    scopeTiers: [
      { name: "Starter Storefront", fit: "Map pin only", deliverables: ["One-page category guide", "Hours, phone & directions", "Stock-check message link"] },
      { name: "Search Visibility Upgrade", fit: "Dated brochure site", deliverables: ["Fast mobile refresh", "Product category SEO & schema", "Local pickup callout"] },
      { name: "AI & Local Growth", fit: "Shops ready for online discovery", deliverables: ["Catalog highlights + FAQ", "AI assistant query optimization", "Local promo & ad playbook"] },
    ],
    diagnosticQuestions: ["What are the top 5 items people walk in asking for?", "Do customers message ahead to check availability?", "Are you open to simple local pickup inquiries?"],
  },
  {
    id: "service",
    label: "Local Professional & Repair Services",
    typicalScale: "Small independent team, clinic, agency, craft workshop, or repair shop",
    revenueDrivers: ["High-value service inquiries", "Local trust, credentials & clear coverage area", "Fast phone/chat response"],
    commonGaps: ["Unclear list of services & areas served", "Contact form buried or missing direct phone/email", "Zero structured Service + LocalBusiness schema"],
    aiOpportunities: ["Clear FAQ & quote checklist so leads arrive pre-qualified", "Structured service-area schema for AI recommendation engines", "Rapid estimate-request follow-up templates"],
    adAngles: ["Local problem-solution search ads matching exact service words", "Fast response & clear service-area headline", "Real completed-project summary (verified by owner)"],
    websiteBlueprint: ["Core services & neighborhood coverage", "Simple 3-field quote or call CTA", "Credentials, hours & direct contact options"],
    scopeTiers: [
      { name: "Starter Lead Page", fit: "No website or broken link", deliverables: ["Trust-focused one-pager", "Service list & coverage area", "Direct call/email actions"] },
      { name: "Inquiry Refresh", fit: "Gets visits without inquiries", deliverables: ["Quote-ready intake flow", "Service FAQ & mobile speed", "Schema & contact cleanup"] },
      { name: "AI & Local Growth", fit: "Scaling high-ticket local leads", deliverables: ["Full multi-section site", "AI search schema + templates", "Local Search & Maps ad plan"] },
    ],
    diagnosticQuestions: ["Which service brings the highest margin or repeat work?", "What neighborhoods or districts do you cover?", "What info do you need before giving a quote?"],
  },
];

export function matchPlaybook(category: string): BusinessPlaybook {
  const type = businessType(category);
  if (type === "coffee") return PLAYBOOKS.find((p) => p.id === "coffee")!;
  if (type === "food") return PLAYBOOKS.find((p) => p.id === "food")!;
  if (type === "bakery") return PLAYBOOKS.find((p) => p.id === "bakery")!;
  if (type === "beauty") return PLAYBOOKS.find((p) => p.id === "beauty")!;
  if (/shop|store|market|convenience|book|gift|cloth|florist|pet|hardware|furniture|shoe/i.test(category)) {
    return PLAYBOOKS.find((p) => p.id === "retail")!;
  }
  return PLAYBOOKS.find((p) => p.id === "service")!;
}

export type BusinessAnalysis = {
  businessName: string;
  category: string;
  scaleEstimate: "micro" | "local_established" | "chain_signal";
  scaleLabel: string;
  scaleNote: string;
  verification: BusinessVerification;
  playbook: BusinessPlaybook;
  priorityLevel: "high" | "medium" | "low";
  prioritySummary: string;
  strengths: string[];
  opportunities: string[];
  recommendedScope: ScopeTier;
  agentBrief: string;
  outreachSubject: string;
  outreachBody: string;
  recommendedChannel: string;
  recommendedRecipient: string | null;
};

export function analyzeBusiness(
  place: Pick<Place, "name" | "category" | "address" | "website" | "phone" | "email" | "country" | "socials" | "hours" | "chainTagged">,
  report?: ResearchReport | null,
  playbookOverride?: PlaybookId,
): BusinessAnalysis {
  const bestEmail = place.email || report?.emails[0]?.value || null;
  const bestPhone = place.phone || report?.phones[0]?.value || null;
  const mergedSocials = [
    ...(place.socials ?? []),
    ...(report?.socials.map((s) => ({ platform: s.platform, url: s.url })) ?? []),
  ];
  const uniqueSocials = mergedSocials.filter((item, idx, arr) => arr.findIndex((other) => other.url === item.url) === idx);
  const verification = verifyBusiness({
    website: place.website,
    email: bestEmail,
    phone: bestPhone,
    country: place.country,
    socials: uniqueSocials,
    hours: place.hours,
    address: place.address,
  });
  const playbook = (playbookOverride && PLAYBOOKS.find((p) => p.id === playbookOverride)) || matchPlaybook(place.category);

  const scaleEstimate = place.chainTagged
    ? "chain_signal"
    : verification.hasWebsite && verification.socialsCount > 0 && verification.hasHours
      ? "local_established"
      : "micro";
  const scaleLabel = scaleEstimate === "chain_signal"
    ? "Chain or multi-location signal"
    : scaleEstimate === "local_established"
      ? "Established independent"
      : "Small independent shop";
  const scaleNote = "Heuristic estimate from public listing tags, website presence, hours, and social links. Verify actual size and budget with the owner.";

  const priorityLevel = !place.chainTagged && !verification.hasWebsite && verification.readiness !== "limited"
    ? "high"
    : !place.chainTagged && (!verification.hasWebsite || verification.missing.length >= 2)
      ? "medium"
      : "low";
  const prioritySummary = priorityLevel === "high"
    ? "Strong independent prospect missing a website with reachable contact details."
    : priorityLevel === "medium"
      ? "Independent prospect with clear website, contact, or AI-search gaps to confirm."
      : "Lower priority or already has a stronger digital footprint / chain tag.";

  const strengths = [
    verification.hasWebsite ? `Website listed (${verification.websiteHost})` : null,
    verification.emailValid ? `Valid email found (${bestEmail})` : null,
    verification.phoneValid ? `Valid phone listed (${bestPhone})` : null,
    verification.socialsCount > 0 ? `${verification.socialsCount} social profile${verification.socialsCount > 1 ? "s" : ""} found` : null,
    verification.hasHours ? "Opening hours listed" : null,
    verification.hasAddress ? "Street address listed" : null,
  ].filter((item): item is string => item !== null);

  const opportunities = [
    !verification.hasWebsite ? "Build a fast mobile-first first website" : "Audit mobile UX, speed, and main customer CTA",
    ...playbook.aiOpportunities.slice(0, 2),
    playbook.adAngles[0],
  ];

  const recommendedScope = !verification.hasWebsite
    ? playbook.scopeTiers[0]
    : verification.readiness === "ready" && verification.socialsCount > 0
      ? playbook.scopeTiers[2]
      : playbook.scopeTiers[1];

  const recommendedChannel = report?.recommendedChannel
    ?? (verification.emailValid ? "email" : verification.phoneValid ? "phone" : verification.socialsCount > 0 ? "social" : "in_person");
  const recommendedRecipient = report?.recommendedTarget
    ?? (recommendedChannel === "email" ? bestEmail : recommendedChannel === "phone" ? bestPhone : recommendedChannel === "social" ? uniqueSocials[0]?.url ?? null : null);

  const agentBrief = [
    `Analyze & build a tailored concept website for ${place.name} (${place.category}).`,
    `Scale estimate: ${scaleLabel}. Priority: ${priorityLevel}.`,
    verification.country ? `Country: ${verification.country}.` : null,
    verification.hasAddress ? `Address: ${place.address}.` : null,
    verification.hasWebsite ? `Current website: ${place.website} (title: ${report?.title ?? "not fetched"}).` : "Current website: None listed — confirm before claiming.",
    bestEmail ? `Email: ${bestEmail}.` : null,
    bestPhone ? `Phone: ${bestPhone}.` : null,
    report?.headings.length ? `Observed site headings: ${report.headings.join(" | ")}.` : null,
    `Matched playbook: ${playbook.label} — Recommended scope: ${recommendedScope.name} (${recommendedScope.deliverables.join(", ")}).`,
    `AI-era focus: ${playbook.aiOpportunities.join("; ")}.`,
    "Use ONLY verified facts above. Never invent prices, staff names, awards, or unverified reviews. Mark missing details clearly for the owner to confirm.",
  ].filter(Boolean).join("\n");

  const outreachSubject = `A quick website & AI visibility idea for ${place.name}`;
  const outreachBody = [
    `Hi ${place.name} team,`,
    !verification.hasWebsite
      ? `I came across your local listing and couldn’t find a website linked yet. Do you already have one?`
      : `I looked over ${verification.websiteHost} and spotted a practical way to make it easier for mobile visitors and AI search tools to find your hours, services, and contact details.`,
    `If useful, I can share a lightweight preview built around ${recommendedScope.name.toLowerCase()} (${recommendedScope.deliverables.slice(0, 2).join(" and ").toLowerCase()}). No pressure at all.`,
    "Would you like me to send the preview link?",
  ].join("\n\n");

  return {
    businessName: place.name,
    category: place.category,
    scaleEstimate,
    scaleLabel,
    scaleNote,
    verification,
    playbook,
    priorityLevel,
    prioritySummary,
    strengths,
    opportunities,
    recommendedScope,
    agentBrief,
    outreachSubject,
    outreachBody,
    recommendedChannel,
    recommendedRecipient,
  };
}

export function buildAnalysisUrl(origin: string, place: Pick<Place, "name" | "category" | "address" | "website" | "phone" | "email" | "country">): string {
  const params = new URLSearchParams();
  params.set("name", place.name);
  if (place.category) params.set("category", place.category);
  if (place.address && place.address !== "Address not provided") params.set("address", place.address);
  if (place.website) params.set("website", place.website);
  if (place.phone) params.set("phone", place.phone);
  if (place.email) params.set("email", place.email);
  if (place.country) params.set("country", place.country);
  return `${origin}/analyze?${params.toString()}`;
}

