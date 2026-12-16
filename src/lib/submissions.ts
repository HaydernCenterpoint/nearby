import { safeWebUrl, type Place } from "./places";

export type SubmissionInput = {
  name: string;
  category: string;
  address: string;
  lat: number;
  lng: number;
  website: string;
  phone: string;
};

export type SubmissionStatus = "pending" | "approved" | "rejected";

export type Submission = {
  id: number;
  name: string;
  category: string;
  address: string;
  lat: number;
  lng: number;
  website: string | null;
  phone: string | null;
  status: SubmissionStatus;
  createdAt: string;
};

export type SubmissionResult = { ok: true; submission: Submission } | { ok: false; error: string };

const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "";

export function normalizeSubmission(raw: unknown): { ok: true; value: SubmissionInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, error: "Invalid submission." };
  const body = raw as Record<string, unknown>;
  const name = clean(body.name, 120);
  const category = clean(body.category, 60);
  const address = clean(body.address, 220);
  const websiteRaw = clean(body.website, 500);
  const phoneRaw = clean(body.phone, 40);
  const lat = body.lat;
  const lng = body.lng;
  if (name.length < 2) return { ok: false, error: "Enter the business name (at least 2 characters)." };
  if (!category) return { ok: false, error: "Choose a business category." };
  if (typeof lat !== "number" || typeof lng !== "number" || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return { ok: false, error: "Enter valid latitude and longitude coordinates." };
  }
  let website: string | null = null;
  if (websiteRaw) {
    website = safeWebUrl(/^[a-z][a-z\d+.-]*:/i.test(websiteRaw) ? websiteRaw : `https://${websiteRaw}`);
    if (!website) return { ok: false, error: "Enter a valid http or https website." };
  }
  const phone = phoneRaw ? phoneRaw.replace(/[^\d+()\-\s.]/g, "").trim() : "";
  if (phoneRaw && (phone.length < 6 || (phone.match(/\d/g)?.length ?? 0) < 6)) return { ok: false, error: "Enter a valid phone number." };
  return { ok: true, value: { name, category, address, lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6, website: website ?? "", phone } };
}

export function submissionToPlace(submission: Submission): Place {
  return {
    id: `community-${submission.id}`,
    name: submission.name,
    category: submission.category,
    address: submission.address || "Address not provided",
    lat: submission.lat,
    lng: submission.lng,
    rating: null,
    reviewCount: null,
    website: submission.website,
    phone: submission.phone,
    email: null,
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${submission.lat},${submission.lng}`,
    hours: [],
    openNow: null,
    photoName: null,
    source: "community",
  };
}
