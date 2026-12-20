import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export const AUDIT_MAX_BYTES = 512 * 1024;
export const AUDIT_TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 3;
const runtimeFetch = globalThis.fetch;

export type AuditFinding = {
  id: "https" | "viewport" | "metadata" | "phone" | "hours" | "services";
  title: string;
  status: "good" | "opportunity";
  observed: string;
  evidence: string;
  suggestion: string;
  sourceUrl: string;
};

export type SiteAudit = {
  url: string;
  finalUrl: string;
  fetchedAt: string;
  bytes: number;
  truncated: boolean;
  findings: AuditFinding[];
};

type Address = { address: string; family: number };
type Lookup = (hostname: string, options: { all: true; verbatim: true }) => Promise<Address[]>;

export type AuditOptions = {
  fetchImpl?: typeof fetch;
  lookup?: Lookup;
  maxBytes?: number;
  timeoutMs?: number;
  now?: () => Date;
};

export class AuditError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "AuditError";
    this.status = status;
  }
}

function ipv4Bytes(address: string) {
  const parts = address.split(".");
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part))) return null;
  const bytes = parts.map(Number);
  return bytes.every((part) => part >= 0 && part <= 255) ? bytes : null;
}

function inIpv4Range(bytes: number[], base: string, prefix: number) {
  const network = ipv4Bytes(base);
  if (!network) return false;
  const value = bytes.reduce((result, part) => (result * 256 + part) >>> 0, 0);
  const networkValue = network.reduce((result, part) => (result * 256 + part) >>> 0, 0);
  const mask = (0xffffffff << (32 - prefix)) >>> 0;
  return ((value & mask) >>> 0) === ((networkValue & mask) >>> 0);
}

function publicIpv4(address: string) {
  const bytes = ipv4Bytes(address);
  if (!bytes) return false;
  const ranges: [string, number][] = [
    ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
    ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
    ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24],
    ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
  ];
  return !ranges.some(([base, prefix]) => inIpv4Range(bytes, base, prefix));
}

function ipv6Groups(address: string) {
  const value = address.toLowerCase().split("%")[0];
  if (value.split("::").length > 2) return null;
  const [left = "", right = ""] = value.split("::");
  const leftParts = left ? left.split(":") : [];
  const rightParts = right ? right.split(":") : [];
  const last = rightParts.at(-1) ?? leftParts.at(-1);
  if (last?.includes(".")) {
    const bytes = ipv4Bytes(last);
    if (!bytes) return null;
    const replacement = [((bytes[0] << 8) | bytes[1]).toString(16), ((bytes[2] << 8) | bytes[3]).toString(16)];
    if (rightParts.at(-1) === last) rightParts.splice(-1, 1, ...replacement);
    else leftParts.splice(-1, 1, ...replacement);
  }
  if ([...leftParts, ...rightParts].some((part) => !/^[\da-f]{1,4}$/.test(part))) return null;
  const missing = 8 - leftParts.length - rightParts.length;
  if (missing < 0 || (!value.includes("::") && missing !== 0)) return null;
  const parts = [...leftParts, ...Array(missing).fill("0"), ...rightParts];
  return parts.length === 8 ? parts.map((part) => Number.parseInt(part, 16)) : null;
}

function publicIp(address: string) {
  if (isIP(address) === 4) return publicIpv4(address);
  if (isIP(address) !== 6) return false;
  const groups = ipv6Groups(address);
  if (!groups) return false;
  const [a, b, c, d, e, f, g, h] = groups;
  if (groups.every((group) => group === 0)) return false;
  if (groups.slice(0, 7).every((group) => group === 0) && h === 1) return false;
  if ((a & 0xfe00) === 0xfc00 || (a & 0xffc0) === 0xfe80 || (a & 0xff00) === 0xff00) return false;
  if ((a === 0x2001 && (b === 0x0db8 || b === 0)) || a === 0x2002 || (a === 0x64 && b === 0xff9b)) return false;
  if ([a, b, c, d, e].every((group) => group === 0) && (f === 0xffff || f === 0)) {
    return publicIpv4(`${g >> 8}.${g & 255}.${h >> 8}.${h & 255}`);
  }
  return true;
}

function parseUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new AuditError("Enter a valid website URL.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new AuditError("Only HTTP and HTTPS websites can be audited.");
  if (url.username || url.password) throw new AuditError("Website URLs with credentials cannot be audited.");
  if (url.toString().length > 2048) throw new AuditError("The website URL is too long.");
  return url;
}

function timeoutError() {
  return new AuditError("The website took too long to respond. Try again or review it manually.", 504);
}

async function publicDestination(value: string, resolve: Lookup, signal: AbortSignal) {
  const url = parseUrl(value);
  const hostname = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "").toLowerCase();
  if (isIP(hostname)) {
    if (!publicIp(hostname)) throw new AuditError("Private, local, and reserved network addresses cannot be audited.");
    return { url, addresses: [{ address: hostname, family: isIP(hostname) }] };
  }
  if (!hostname.includes(".") || hostname === "localhost" || /\.(localhost|local|internal|home|lan)$/.test(hostname) || hostname === "metadata.google.internal") {
    throw new AuditError("Private, local, and reserved hostnames cannot be audited.");
  }
  let addresses: Address[];
  let onAbort: (() => void) | undefined;
  const aborted = new Promise<never>((_, reject) => {
    onAbort = () => reject(timeoutError());
    if (signal.aborted) onAbort();
    else signal.addEventListener("abort", onAbort, { once: true });
  });
  try {
    addresses = await Promise.race([resolve(hostname, { all: true, verbatim: true }), aborted]);
  } catch (error) {
    if (signal.aborted || (error instanceof AuditError && error.status === 504)) throw timeoutError();
    throw new AuditError("The website hostname could not be resolved. Check the URL and try again.", 502);
  } finally {
    if (onAbort) signal.removeEventListener("abort", onAbort);
  }
  if (!addresses.length || addresses.some(({ address }) => !publicIp(address))) {
    throw new AuditError("The website resolves to a private, local, or reserved network address and cannot be audited.");
  }
  return { url, addresses };
}

export async function fetchNodePinned(url: URL, addresses: Address[], init: RequestInit) {
  const { Agent, fetch: undiciFetch } = await import("undici");
  const agent = new Agent({
    connect: {
      lookup: (_hostname, options, callback) => {
        if (options.all) callback(null, addresses);
        else callback(null, addresses[0].address, addresses[0].family);
      },
    },
  });
  try {
    const response = await undiciFetch(url, { ...init, dispatcher: agent } as unknown as Parameters<typeof undiciFetch>[1]);
    return {
      response: response as unknown as Response,
      close: () => agent.close().catch(() => undefined),
    };
  } catch (error) {
    await agent.destroy().catch(() => undefined);
    throw error;
  }
}

function pinNodeFetch(options: AuditOptions, fetchImpl: typeof fetch) {
  const cloudflare = typeof (globalThis as { WebSocketPair?: unknown }).WebSocketPair !== "undefined"
    || globalThis.navigator?.userAgent === "Cloudflare-Workers";
  return !options.fetchImpl && fetchImpl === runtimeFetch && !cloudflare && typeof process !== "undefined" && Boolean(process.versions?.node);
}

function attributes(tag: string) {
  const result: Record<string, string> = {};
  const openingTag = tag.match(/^<[^>]+>/)?.[0] ?? tag;
  const pattern = /([:\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  for (const match of openingTag.matchAll(pattern)) result[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? "";
  return result;
}

function decode(value: string) {
  const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" };
  return value.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (entity, name: string) => {
    if (name.startsWith("#x") || name.startsWith("#")) {
      const codePoint = Number.parseInt(name.slice(name.startsWith("#x") ? 2 : 1), name.startsWith("#x") ? 16 : 10);
      try {
        return String.fromCodePoint(codePoint);
      } catch {
        return entity;
      }
    }
    return entities[name.toLowerCase()] ?? entity;
  });
}

function snippet(value: string, max = 280) {
  const normalized = value.replace(/\s+/g, " ").trim();
  return normalized.length > max ? `${normalized.slice(0, max - 1)}…` : normalized;
}

function sourceExcerpt(html: string, pattern: RegExp) {
  const match = pattern.exec(html);
  if (!match || match.index === undefined) return null;
  return snippet(html.slice(Math.max(0, match.index - 60), match.index + match[0].length + 100));
}

function headExcerpt(html: string) {
  return (sourceExcerpt(html, /<head\b[^>]*>/i) ?? snippet(html.slice(0, 240))) || "The fetched HTML document was empty.";
}

function finding(id: AuditFinding["id"], title: string, good: boolean, observed: string, evidence: string, suggestion: string, sourceUrl: string): AuditFinding {
  return { id, title, status: good ? "good" : "opportunity", observed, evidence, suggestion, sourceUrl };
}

export function analyzeHtml(html: string, finalUrl: string, bytes: number, truncated: boolean, fetchedAt: string, requestedUrl = finalUrl): SiteAudit {
  const scope = truncated ? `the first ${bytes.toLocaleString("en-US")} bytes of fetched HTML` : "the fetched HTML";
  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
  const viewportTag = metaTags.find((tag) => attributes(tag).name?.toLowerCase() === "viewport");
  const descriptionTag = metaTags.find((tag) => attributes(tag).name?.toLowerCase() === "description");
  const titleMatch = html.match(/<title\b[^>]*>[\s\S]*?<\/title>/i);
  const title = titleMatch ? decode(titleMatch[0].replace(/<[^>]+>/g, "")).trim() : "";
  const description = descriptionTag ? decode(attributes(descriptionTag).content ?? "").trim() : "";
  const anchors = html.match(/<a\b[^>]*>[\s\S]*?<\/a>/gi) ?? [];
  const phoneAnchor = anchors.find((tag) => attributes(tag).href?.trim().toLowerCase().startsWith("tel:"));
  const servicePattern = /(?:menu|services?|pricing|speisekarte|preise|thực\s*đơn|dịch\s*vụ|bảng\s*giá)/i;
  const serviceAnchor = anchors.find((tag) => {
    const attrs = attributes(tag);
    return servicePattern.test(attrs.href ?? "") || servicePattern.test(decode(tag.replace(/<[^>]+>/g, " ")));
  });
  const hoursPattern = /(?:opening[\s_-]*hours?|business[\s_-]*hours?|openingHours|öffnungszeiten|giờ\s*mở\s*cửa)/i;
  const hoursMatch = sourceExcerpt(html, hoursPattern);
  const https = new URL(finalUrl).protocol === "https:";
  const metadataGood = Boolean(title && description);
  const missingMetadata = [!title && "a title", !description && "a meta description"].filter(Boolean).join(" or ");
  const phone = phoneAnchor ? attributes(phoneAnchor).href : "";
  const serviceText = serviceAnchor ? decode(serviceAnchor.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim() : "";
  const findings = [
    finding("https", "Secure connection", https,
      https ? "The final page URL uses HTTPS." : "The final page URL uses HTTP, not HTTPS.",
      finalUrl,
      https ? "Keep HTTPS enabled and renew its certificate before expiry." : "Serve the site over HTTPS and redirect HTTP visitors to the secure URL.", finalUrl),
    finding("viewport", "Mobile viewport", Boolean(viewportTag),
      viewportTag ? "A viewport meta tag is present in the fetched HTML." : `No viewport meta tag was found in ${scope}.`,
      viewportTag ? snippet(viewportTag) : headExcerpt(html),
      viewportTag ? "Keep the viewport declaration and test the layout on narrow screens." : "Add a responsive viewport meta tag, then check the page on a phone.", finalUrl),
    finding("metadata", "Search preview", metadataGood,
      metadataGood ? `The HTML includes a title (“${snippet(title, 100)}”) and a meta description.` : `The HTML is missing ${missingMetadata}.`,
      snippet([titleMatch?.[0], descriptionTag].filter(Boolean).join(" ")) || headExcerpt(html),
      metadataGood ? "Keep the title and description accurate and specific to this business." : "Add a concise, unique page title and meta description that identify the business and its main offering.", finalUrl),
    finding("phone", "Click-to-call", Boolean(phoneAnchor),
      phoneAnchor ? `A click-to-call link is present (${snippet(phone, 80)}).` : `No tel: link was found in ${scope}.`,
      phoneAnchor ? snippet(phoneAnchor) : `Checked ${scope}; no anchor with an href beginning tel: was present.`,
      phoneAnchor ? "Keep the phone action visible and confirm that the number is current." : "If the business takes calls, add a visible tel: link using its confirmed phone number.", finalUrl),
    finding("hours", "Opening hours", Boolean(hoursMatch),
      hoursMatch ? "Opening-hours text or markup was found in the fetched HTML." : `No labelled opening-hours text or markup was found in ${scope}.`,
      hoursMatch ?? `Checked ${scope} for opening-hours labels and openingHours markup; no match was present.`,
      hoursMatch ? "Keep the displayed hours current and consistent with the business listing." : "Publish current opening hours as crawlable text and keep them consistent with the listing.", finalUrl),
    finding("services", "Menu or services", Boolean(serviceAnchor),
      serviceAnchor ? `A menu, services, or pricing link was found${serviceText ? ` (“${snippet(serviceText, 80)}”)` : ""}.` : `No link labelled as a menu, services, or pricing was found in ${scope}.`,
      serviceAnchor ? snippet(serviceAnchor) : `Checked ${scope} and its anchors for menu, services, and pricing labels; no match was present.`,
      serviceAnchor ? "Keep this offering easy to reach and confirm that its destination is current." : "Add a clear, crawlable menu, services, or pricing link so customers can understand the offering.", finalUrl),
  ];
  return { url: requestedUrl, finalUrl, fetchedAt, bytes, truncated, findings };
}

async function readHtml(response: Response, maxBytes: number) {
  if (!response.body) return { html: "", bytes: 0, truncated: false };
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  let truncated = false;
  try {
    while (bytes < maxBytes) {
      const { done, value } = await reader.read();
      if (done) break;
      const remaining = maxBytes - bytes;
      chunks.push(value.slice(0, remaining));
      bytes += Math.min(value.byteLength, remaining);
      if (value.byteLength > remaining) {
        truncated = true;
        break;
      }
    }
    if (!truncated && bytes === maxBytes) {
      const next = await reader.read();
      truncated = !next.done;
    }
    if (truncated) await reader.cancel().catch(() => undefined);
  } finally {
    reader.releaseLock();
  }
  const html = chunks.map((chunk, index) => decoder.decode(chunk, { stream: index < chunks.length - 1 })).join("") + decoder.decode();
  return { html, bytes, truncated };
}

function usefulHtml(html: string) {
  const withoutCode = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ");
  const text = decode(withoutCode.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  if (text.length < 80 && /<script\b/i.test(html)) {
    throw new AuditError("This page needs JavaScript to show its content, so a static HTML audit would not be reliable. Review it manually and enter your observation below.", 422);
  }
  if (!text && !/<(?:title|meta|a)\b/i.test(html)) throw new AuditError("The response did not contain readable HTML. Review the site manually and enter your observation below.", 422);
}

export async function auditSite(value: string, options: AuditOptions = {}): Promise<SiteAudit> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const resolve = options.lookup ?? lookup;
  const maxBytes = options.maxBytes ?? AUDIT_MAX_BYTES;
  const timeoutMs = options.timeoutMs ?? AUDIT_TIMEOUT_MS;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  let current = parseUrl(value.trim()).toString();
  const requestedUrl = current;
  try {
    for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects += 1) {
      const { url, addresses } = await publicDestination(current, resolve, controller.signal);
      let response: Response;
      let close: (() => Promise<void>) | undefined;
      const init: RequestInit = {
        method: "GET",
        headers: { Accept: "text/html,application/xhtml+xml", "User-Agent": "NearbySiteAudit/1.0" },
        cache: "no-store",
        credentials: "omit",
        redirect: "manual",
        referrerPolicy: "no-referrer",
        signal: controller.signal,
      };
      try {
        try {
          if (pinNodeFetch(options, fetchImpl)) {
            const pinned = await fetchNodePinned(url, addresses, init);
            response = pinned.response;
            close = pinned.close;
          } else {
            response = await fetchImpl(url, init);
          }
        } catch (error) {
          if (controller.signal.aborted || (error instanceof Error && error.name === "AbortError")) throw timeoutError();
          throw new AuditError("The website could not be reached. Check the URL or review it manually.", 502);
        }
        if ([301, 302, 303, 307, 308].includes(response.status)) {
          await response.body?.cancel().catch(() => undefined);
          const location = response.headers.get("location");
          if (!location) throw new AuditError("The website returned an invalid redirect.", 502);
          if (redirects === MAX_REDIRECTS) throw new AuditError("The website redirected too many times. Check the URL or review it manually.", 502);
          try {
            current = new URL(location, url).toString();
          } catch {
            throw new AuditError("The website returned an invalid redirect.", 502);
          }
          continue;
        }
        if (!response.ok) {
          await response.body?.cancel().catch(() => undefined);
          throw new AuditError(`The website returned HTTP ${response.status}. Check the URL or review it manually.`, 502);
        }
        const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
        if (contentType && !contentType.includes("text/html") && !contentType.includes("application/xhtml+xml")) {
          await response.body?.cancel().catch(() => undefined);
          throw new AuditError("The URL did not return an HTML page. Try the business homepage instead.", 422);
        }
        const { html, bytes, truncated } = await readHtml(response, maxBytes);
        if (!contentType && !/^\s*(?:<!doctype\s+html|<html\b|<head\b|<body\b)/i.test(html)) {
          throw new AuditError("The URL did not return recognizable HTML. Try the business homepage instead.", 422);
        }
        usefulHtml(html);
        return analyzeHtml(html, url.toString(), bytes, truncated, (options.now ?? (() => new Date()))().toISOString(), requestedUrl);
      } finally {
        await close?.();
      }
    }
    throw new AuditError("The website redirected too many times.", 502);
  } finally {
    clearTimeout(timeout);
  }
}
