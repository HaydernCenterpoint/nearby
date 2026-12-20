import type { Place } from "./places";

export type AttributedValue = { value: string; sourceUrl: string };
export type SocialProfile = { platform: string; url: string; sourceUrl: string };

export type ResearchReport = {
  businessName: string;
  websiteChecked: string | null;
  pagesChecked: string[];
  title: string | null;
  description: string | null;
  headings: string[];
  emails: AttributedValue[];
  phones: AttributedValue[];
  contactPages: AttributedValue[];
  socials: SocialProfile[];
  recommendedChannel: "email" | "contact_page" | "phone" | "social" | "in_person";
  recommendedTarget: string | null;
  summary: string;
  warnings: string[];
};

const MAX_BYTES = 300_000;
const MAX_REDIRECTS = 2;
const FETCH_TIMEOUT_MS = 8_000;
const USER_AGENT = "NearbyBot/1.0 (+https://nearby.wilk-6dc.workers.dev)";

const SOCIAL_HOSTS: [RegExp, string][] = [
  [/(?:^|\.)(?:facebook|fb)\.com$/i, "Facebook"],
  [/(?:^|\.)instagram\.com$/i, "Instagram"],
  [/(?:^|\.)(?:x|twitter)\.com$/i, "X"],
  [/(?:^|\.)tiktok\.com$/i, "TikTok"],
  [/(?:^|\.)linkedin\.com$/i, "LinkedIn"],
  [/(?:^|\.)(?:youtube\.com|youtu\.be)$/i, "YouTube"],
  [/(?:^|\.)zalo\.me$/i, "Zalo"],
  [/(?:^|\.)threads\.net$/i, "Threads"],
];

const IGNORE_EMAIL_DOMAINS = /(?:example\.(?:com|org|net)|sentry\.io|wixpress\.com|wix\.com|cloudflare\.com|w3\.org|schema\.org|googleapis\.com|googleusercontent\.com)$/i;
const IGNORE_EMAIL_EXT = /\.(?:png|jpe?g|gif|webp|svg|ico|css|js)$/i;

function isPrivateIpv4(host: string): boolean {
  const match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!match) return false;
  const parts = match.slice(1).map(Number);
  if (parts.some((n) => n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

export function isSafePublicUrl(raw: string): URL | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password) return null;
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".home.arpa")) {
    return null;
  }
  if (isPrivateIpv4(host)) return null;
  if (host.includes(":")) {
    // Reject IPv6 literals outright for simplicity and safety (loopback, link-local, ULA, v4-mapped).
    return null;
  }
  if (!host.includes(".")) return null;
  return url;
}

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'",
  rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…",
};

function decodeHtml(input: string): string {
  return input
    .replace(/&([a-z]+);/gi, (match, name) => NAMED_ENTITIES[name.toLowerCase()] ?? match)
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);/g, (_, n) => {
      const code = Number(n);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : "";
    })
    .replace(/\s+/g, " ")
    .trim();
}

function stripTags(html: string): string {
  return decodeHtml(html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " "));
}

function cleanEmail(raw: string): string | null {
  const value = raw.replace(/^mailto:/i, "").split("?")[0].trim().toLowerCase();
  if (value.length < 6 || value.length > 160) return null;
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(value)) return null;
  const domain = value.split("@")[1];
  if (IGNORE_EMAIL_DOMAINS.test(domain) || IGNORE_EMAIL_EXT.test(value)) return null;
  return value;
}

function classifySocial(rawUrl: string): SocialProfile | null {
  const url = isSafePublicUrl(rawUrl);
  if (!url) return null;
  const path = url.pathname.toLowerCase();
  if (path === "/" || path === "" || /\/(?:sharer|share|intent\/tweet|dialog\/|plugins\/|home\.php|login|signup)\b/.test(path)) {
    return null;
  }
  for (const [pattern, platform] of SOCIAL_HOSTS) {
    if (pattern.test(url.hostname)) {
      url.search = "";
      url.hash = "";
      return { platform, url: url.toString(), sourceUrl: "" };
    }
  }
  return null;
}

function extractSameAs(html: string): string[] {
  const urls: string[] = [];
  const regex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim());
      const queue: unknown[] = Array.isArray(parsed) ? [...parsed] : [parsed];
      while (queue.length) {
        const node = queue.shift();
        if (!node || typeof node !== "object") continue;
        const record = node as Record<string, unknown>;
        if (typeof record.sameAs === "string") urls.push(record.sameAs);
        else if (Array.isArray(record.sameAs)) {
          for (const item of record.sameAs) if (typeof item === "string") urls.push(item);
        }
        if (Array.isArray(record["@graph"])) queue.push(...record["@graph"]);
      }
    } catch {
      // Ignore invalid JSON-LD blocks on third-party sites.
    }
  }
  return urls;
}

export type ParsedPage = {
  title: string | null;
  description: string | null;
  headings: string[];
  emails: AttributedValue[];
  phones: AttributedValue[];
  socials: SocialProfile[];
  contactLinks: string[];
};

export function parseBusinessHtml(html: string, pageUrl: string): ParsedPage {
  const base = new URL(pageUrl);
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeHtml(titleMatch[1]).slice(0, 140) || null : null;

  const descMatch =
    html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*name=["']description["']/i);
  const description = descMatch ? decodeHtml(descMatch[1]).slice(0, 260) || null : null;

  const headings: string[] = [];
  const headingSeen = new Set<string>();
  const headingRegex = /<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi;
  let hm: RegExpExecArray | null;
  while ((hm = headingRegex.exec(html)) !== null && headings.length < 10) {
    const text = stripTags(hm[1]).slice(0, 100);
    if (text.length >= 2 && !headingSeen.has(text.toLowerCase())) {
      headingSeen.add(text.toLowerCase());
      headings.push(text);
    }
  }

  const emails: AttributedValue[] = [];
  const emailSeen = new Set<string>();
  const addEmail = (raw: string) => {
    const email = cleanEmail(raw);
    if (email && !emailSeen.has(email)) {
      emailSeen.add(email);
      emails.push({ value: email, sourceUrl: pageUrl });
    }
  };

  const phones: AttributedValue[] = [];
  const phoneSeen = new Set<string>();
  const addPhone = (raw: string) => {
    const cleaned = decodeHtml(raw.replace(/^tel:/i, "")).replace(/[^\d+()\-\s.]/g, "").trim();
    const digits = cleaned.replace(/\D/g, "");
    if (digits.length >= 7 && digits.length <= 15 && !phoneSeen.has(digits)) {
      phoneSeen.add(digits);
      phones.push({ value: cleaned.slice(0, 32), sourceUrl: pageUrl });
    }
  };

  const socials: SocialProfile[] = [];
  const socialSeen = new Set<string>();
  const addSocial = (raw: string) => {
    const profile = classifySocial(raw);
    if (profile && !socialSeen.has(profile.url)) {
      socialSeen.add(profile.url);
      socials.push({ ...profile, sourceUrl: pageUrl });
    }
  };

  const contactLinks: string[] = [];
  const contactSeen = new Set<string>();

  const hrefRegex = /href=["']([^"']+)["']/gi;
  let lm: RegExpExecArray | null;
  while ((lm = hrefRegex.exec(html)) !== null) {
    const rawHref = decodeHtml(lm[1]);
    if (!rawHref || rawHref.startsWith("#") || /^javascript:/i.test(rawHref)) continue;
    if (/^mailto:/i.test(rawHref)) {
      addEmail(rawHref);
      continue;
    }
    if (/^tel:/i.test(rawHref)) {
      addPhone(rawHref);
      continue;
    }
    let resolved: URL;
    try {
      resolved = new URL(rawHref, base);
    } catch {
      continue;
    }
    addSocial(resolved.toString());
    if (
      resolved.hostname === base.hostname &&
      (resolved.protocol === "https:" || resolved.protocol === "http:") &&
      /\/(?:contact|contact-us|kontakt|lien-he|about|impressum|reach-us)\b/i.test(resolved.pathname) &&
      !contactSeen.has(resolved.toString()) &&
      resolved.pathname !== base.pathname
    ) {
      resolved.hash = "";
      contactSeen.add(resolved.toString());
      contactLinks.push(resolved.toString());
    }
  }

  for (const sameAsUrl of extractSameAs(html)) addSocial(sameAsUrl);

  const visibleText = stripTags(html);
  const emailTextRegex = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
  let em: RegExpExecArray | null;
  while ((em = emailTextRegex.exec(visibleText)) !== null && emails.length < 8) {
    addEmail(em[0]);
  }

  return { title, description, headings, emails: emails.slice(0, 8), phones: phones.slice(0, 6), socials: socials.slice(0, 10), contactLinks: contactLinks.slice(0, 2) };
}

async function fetchHtmlLimited(initialUrl: string): Promise<{ url: string; html: string } | { error: string }> {
  let currentUrl = isSafePublicUrl(initialUrl);
  if (!currentUrl) return { error: "Website URL is not a safe public http/https address." };

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const response = await fetch(currentUrl.toString(), {
      method: "GET",
      redirect: "manual",
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location || hop === MAX_REDIRECTS) return { error: "Website redirected too many times." };
      const nextUrl = isSafePublicUrl(new URL(location, currentUrl).toString());
      if (!nextUrl) return { error: "Website redirected to a disallowed address." };
      currentUrl = nextUrl;
      continue;
    }
    if (!response.ok) return { error: `Website returned HTTP ${response.status}.` };
    const contentType = response.headers.get("content-type") || "";
    if (!/text\/html|application\/xhtml/i.test(contentType)) {
      return { error: "Website did not return an HTML page." };
    }
    const reader = response.body?.getReader();
    if (!reader) return { url: currentUrl.toString(), html: await response.text().then((t) => t.slice(0, MAX_BYTES)) };
    const chunks: Uint8Array[] = [];
    let total = 0;
    try {
      while (total < MAX_BYTES) {
        const { done, value } = await reader.read();
        if (done) break;
        const take = value.subarray(0, MAX_BYTES - total);
        chunks.push(take);
        total += take.length;
      }
    } finally {
      reader.cancel().catch(() => {});
    }
    const combined = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      combined.set(chunk, offset);
      offset += chunk.length;
    }
    return { url: currentUrl.toString(), html: new TextDecoder().decode(combined) };
  }
  return { error: "Could not fetch website." };
}

function dedupeAttributed(items: AttributedValue[]): AttributedValue[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.value.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function dedupeSocials(items: SocialProfile[]): SocialProfile[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.url.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function researchBusiness(place: Pick<Place, "name" | "category" | "website" | "phone" | "email" | "mapsUrl" | "socials">): Promise<ResearchReport> {
  const warnings: string[] = [];
  const emails: AttributedValue[] = place.email ? [{ value: place.email, sourceUrl: place.mapsUrl }] : [];
  const phones: AttributedValue[] = place.phone ? [{ value: place.phone, sourceUrl: place.mapsUrl }] : [];
  const contactPages: AttributedValue[] = [];
  const socials: SocialProfile[] = (place.socials ?? []).map((item) => ({ ...item, sourceUrl: place.mapsUrl }));
  const pagesChecked: string[] = [];
  let title: string | null = null;
  let description: string | null = null;
  let headings: string[] = [];

  if (place.website) {
    try {
      const home = await fetchHtmlLimited(place.website);
      if ("error" in home) {
        warnings.push(home.error);
      } else {
        pagesChecked.push(home.url);
        const parsed = parseBusinessHtml(home.html, home.url);
        title = parsed.title;
        description = parsed.description;
        headings = parsed.headings;
        emails.push(...parsed.emails);
        phones.push(...parsed.phones);
        socials.push(...parsed.socials);
        for (const link of parsed.contactLinks) {
          contactPages.push({ value: link, sourceUrl: home.url });
        }
        if (parsed.contactLinks[0] && emails.length === 0) {
          try {
            const contact = await fetchHtmlLimited(parsed.contactLinks[0]);
            if (!("error" in contact)) {
              pagesChecked.push(contact.url);
              const contactParsed = parseBusinessHtml(contact.html, contact.url);
              emails.push(...contactParsed.emails);
              phones.push(...contactParsed.phones);
              socials.push(...contactParsed.socials);
            }
          } catch {
            // Contact page fetch is optional.
          }
        }
      }
    } catch {
      warnings.push("Could not reach the listed website before timeout.");
    }
  } else {
    warnings.push("No website is listed on this map entry, so only listing contact details were checked.");
  }

  const finalEmails = dedupeAttributed(emails);
  const finalPhones = dedupeAttributed(phones);
  const finalContacts = dedupeAttributed(contactPages);
  const finalSocials = dedupeSocials(socials);

  let recommendedChannel: ResearchReport["recommendedChannel"] = "in_person";
  let recommendedTarget: string | null = place.mapsUrl;
  if (finalEmails[0]) {
    recommendedChannel = "email";
    recommendedTarget = finalEmails[0].value;
  } else if (finalContacts[0]) {
    recommendedChannel = "contact_page";
    recommendedTarget = finalContacts[0].value;
  } else if (finalPhones[0]) {
    recommendedChannel = "phone";
    recommendedTarget = finalPhones[0].value;
  } else if (finalSocials[0]) {
    recommendedChannel = "social";
    recommendedTarget = finalSocials[0].url;
  }

  const summaryParts = [
    title ? `Site title: “${title}”.` : null,
    description ? description : null,
    finalEmails.length ? `Found ${finalEmails.length} email${finalEmails.length > 1 ? "s" : ""}.` : null,
    finalSocials.length ? `Social links: ${[...new Set(finalSocials.map((s) => s.platform))].join(", ")}.` : null,
    !finalEmails.length && !finalSocials.length && !finalPhones.length ? "No public email, phone, or social links were found." : null,
  ].filter(Boolean);

  return {
    businessName: place.name,
    websiteChecked: place.website,
    pagesChecked,
    title,
    description,
    headings,
    emails: finalEmails,
    phones: finalPhones,
    contactPages: finalContacts,
    socials: finalSocials,
    recommendedChannel,
    recommendedTarget,
    summary: summaryParts.join(" "),
    warnings,
  };
}
