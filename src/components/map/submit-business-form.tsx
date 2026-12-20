"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CircleNotch, CrosshairSimple } from "@phosphor-icons/react";
import { AnimatedSelect } from "@/components/ui/animated-select";
import { CATEGORIES, type Place } from "@/lib/places";
import { normalizeSubmission } from "@/lib/submissions";

const field = "mt-1.5 block min-h-11 w-full rounded-lg border border-ink/20 bg-white px-3 py-2 text-base text-ink placeholder:text-muted sm:text-sm";

export function SubmitBusinessForm() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", category: "Coffee", address: "", lat: "", lng: "", website: "", phone: "" });
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<Place | null>(null);

  function update(key: keyof typeof form, value: string) {
    setError("");
    setForm((current) => ({ ...current, [key]: value }));
  }

  function locate() {
    if (!navigator.geolocation || !window.isSecureContext) {
      setError("Location requires HTTPS or localhost. Enter coordinates instead.");
      return;
    }
    setLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        setForm((current) => ({ ...current, lat: coords.latitude.toFixed(6), lng: coords.longitude.toFixed(6) }));
      },
      () => {
        setLocating(false);
        setError("Couldn’t get your location. Allow location access or enter coordinates.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = normalizeSubmission({ ...form, lat: Number(form.lat), lng: Number(form.lng) });
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (response.status === 401) {
        router.push("/sign-in");
        return;
      }
      if (!response.ok) {
        setError(data.error || "Couldn’t save the business. Try again.");
        return;
      }
      setSaved(data.place);
    } catch {
      setError("Couldn’t reach Nearby. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (saved) {
    return (
      <div role="status" className="rounded-2xl border hairline bg-white p-6 md:p-8">
        <p className="text-sm font-medium text-moss">Saved to the map</p>
        <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight">{saved.name}</h2>
        <p className="mt-3 leading-relaxed text-secondary">Your business is listed with a Community submitted label and can now be reviewed like any other listing.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/map" className="btn-primary text-sm">Open the map <ArrowRight size={18} aria-hidden="true" /></Link>
          <Link href="/account" className="btn-quiet text-sm">View your submissions</Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border hairline bg-white p-5 sm:p-7" noValidate>
      <div className="grid gap-5 md:grid-cols-2">
        <label className="text-sm font-semibold">Business name *
          <input required maxLength={120} value={form.name} onChange={(e) => update("name", e.target.value)} className={field} placeholder="e.g. Lan’s Corner Cafe" />
        </label>
        <div className="text-sm font-semibold">
          <span>Category *</span>
          <AnimatedSelect
            ariaLabel="Category"
            value={form.category}
            fullWidth
            className="mt-1.5"
            buttonClassName="min-h-11 rounded-lg border-ink/20 px-3 text-base font-normal sm:text-sm"
            options={[
              ...CATEGORIES.filter((item) => item.icon !== "all").map((item) => ({ value: item.label, label: item.label })),
              { value: "Local business", label: "Other local business" },
            ]}
            onChange={(next) => update("category", next)}
          />
        </div>
        <label className="text-sm font-semibold md:col-span-2">Address
          <input maxLength={220} value={form.address} onChange={(e) => update("address", e.target.value)} className={field} placeholder="Street, neighborhood, city" />
        </label>
        <label className="text-sm font-semibold">Latitude *
          <input required inputMode="decimal" value={form.lat} onChange={(e) => update("lat", e.target.value)} className={field} placeholder="16.067000" />
        </label>
        <label className="text-sm font-semibold">Longitude *
          <input required inputMode="decimal" value={form.lng} onChange={(e) => update("lng", e.target.value)} className={field} placeholder="108.221000" />
        </label>
        <div className="md:col-span-2">
          <button type="button" onClick={locate} disabled={locating || busy} className="btn-quiet min-h-11 px-4 text-sm disabled:opacity-60">
            {locating ? <CircleNotch size={18} className="animate-spin" aria-hidden="true" /> : <CrosshairSimple size={18} aria-hidden="true" />}
            {locating ? "Finding your location…" : "Use my current location"}
          </button>
          <p className="mt-2 text-xs leading-relaxed text-muted">Coordinates place the pin on the map. Your coordinates are stored to six decimal places.</p>
        </div>
        <label className="text-sm font-semibold">Website
          <input inputMode="url" maxLength={500} value={form.website} onChange={(e) => update("website", e.target.value)} className={field} placeholder="https://example.com" />
        </label>
        <label className="text-sm font-semibold">Phone
          <input inputMode="tel" maxLength={40} value={form.phone} onChange={(e) => update("phone", e.target.value)} className={field} placeholder="+84 236 123 456" />
        </label>
      </div>
      {error && <p role="alert" className="mt-5 rounded-lg bg-sand px-4 py-3 text-sm">{error}</p>}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || locating} className="btn-primary text-sm disabled:opacity-60">
          {busy && <CircleNotch size={18} className="animate-spin" aria-hidden="true" />}
          {busy ? "Saving…" : "Add to the map"}
        </button>
        <Link href="/map" className="inline-flex min-h-11 items-center gap-2 px-2 text-sm font-medium text-moss hover:underline"><ArrowLeft size={18} aria-hidden="true" />Back to map</Link>
      </div>
    </form>
  );
}
