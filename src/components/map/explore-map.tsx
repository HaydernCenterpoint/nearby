"use client";

import { useEdition } from "@/components/edition";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft, ArrowRight, Bread, CaretDown, CaretRight, CircleNotch, Coffee, CrosshairSimple, Plus,
  ForkKnife, Globe, GlobeX, ListBullets, MagnifyingGlass, MapPin, MapTrifold, Scissors,
  Star, Storefront, X,
} from "@phosphor-icons/react";
import {
  businessType, categoryName, CATEGORIES, compareLocalPlaces, comparePlacesByDistance, DEFAULT_AREA, DEFAULT_CENTER, distanceMeters, placePhotoUrl, RADII,
  type Place, type PlaceCategory, type PlaceSearchResult, type Position,
} from "@/lib/places";
import { OPPORTUNITY_WEIGHTS, rankOpportunities, type OpportunityReason } from "@/lib/opportunity";
import { BusinessReview, type Draft } from "./business-review";

const OpenMap = dynamic(() => import("./open-map"), { ssr: false });
const GoogleBusinessMap = dynamic(() => import("./google-map"), { ssr: false });
const icons = { all: Storefront, coffee: Coffee, food: ForkKnife, bakery: Bread, beauty: Scissors };
const perPage = 20;
const germanCategories = { all: "Alle", coffee: "Cafés", food: "Restaurants", bakery: "Bäckereien", beauty: "Kosmetik" };
const centerKey = "nearby.center";
const germanReasons: Record<string, string> = {
  "website-listed": "Website angegeben",
  "no-website": "Keine Website angegeben",
  "hours-listed": "Öffnungszeiten angegeben",
  "no-hours": "Keine Öffnungszeiten angegeben",
  "chain-unknown": "Kettenstatus unbekannt",
  "chain-tagged": "Kette markiert",
  "no-chain-tag": "Keine Kettenmarkierung",
  "distance-unknown": "Entfernung unbekannt",
  "distance-500m": "Weniger als 500 m",
  "distance-1km": "Weniger als 1 km",
  "distance-3km": "Weniger als 3 km",
  "distance-5km": "Weniger als 5 km",
  "distance-10km": "Weniger als 10 km",
  "distance-far": "Über 10 km",
};

type SortMode = "map" | "distance" | "opportunity";
type Props = { mapsApiKey: string; mapsMapId: string; initialPlaces: Place[]; initialCenter?: Position | null };

function reasonLabel(reason: OpportunityReason, de: boolean) {
  return de ? germanReasons[reason.id] ?? reason.label : reason.label;
}

function normalized(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");
}

function rounded(center: unknown): Position | null {
  if (!center || typeof center !== "object") return null;
  const { lat, lng } = center as Record<string, unknown>;
  return typeof lat === "number" && typeof lng === "number" ? { lat: Number(lat.toFixed(3)), lng: Number(lng.toFixed(3)) } : null;
}

function savedCenter(): Position | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(centerKey) ?? "null");
    if (!value || typeof value !== "object") return null;
    const { lat, lng } = value as Record<string, unknown>;
    return typeof lat === "number" && typeof lng === "number" ? { lat, lng } : null;
  } catch {
    return null;
  }
}

function rememberCenter(point: Position) {
  try {
    localStorage.setItem(centerKey, JSON.stringify(point));
  } catch {
    /* Keep the session only. */
  }
}

async function locationAllowed() {
  if (!navigator.permissions?.query || !window.isSecureContext) return false;
  try {
    return (await navigator.permissions.query({ name: "geolocation" })).state === "granted" && Boolean(navigator.geolocation);
  } catch {
    return false;
  }
}

export function ExploreMap({ mapsApiKey, mapsMapId, initialPlaces, initialCenter }: Props) {
  const { t, de, edition } = useEdition();
  const google = Boolean(mapsApiKey && mapsMapId);
  const [area, setArea] = useState(google ? "" : DEFAULT_AREA);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<PlaceCategory>("all");
  const [website, setWebsite] = useState("any");
  const [sort, setSort] = useState<SortMode>("map");
  const [radius, setRadius] = useState(google ? 5000 : 1000);
  const [page, setPage] = useState(0);
  const [searchCenter, setSearchCenter] = useState<Position>();
  const [result, setResult] = useState<PlaceSearchResult>({
    places: initialPlaces, center: google ? null : DEFAULT_CENTER, notice: null,
  });
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [notice, setNotice] = useState("");
  const [showMap, setShowMap] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const started = useRef(false);
  const list = useRef<HTMLUListElement>(null);

  const find = useCallback(async (center?: Position, nextCategory = category, nextRadius = radius) => {
    const kind = CATEGORIES.find((item) => item.icon === nextCategory)?.query;
    const words = [kind, query.trim(), center ? "" : area.trim()].filter(Boolean).join(" ");
    if (!center && !(google ? words : area.trim())) {
      setNotice(t("Enter a city or neighborhood, or use Near me.", "Gib eine Stadt oder einen Stadtteil ein oder wähle „In der Nähe“."));
      return;
    }
    setBusy(true);
    setNotice("");
    setPage(0);
    setSelectedId(null);
    setHighlighted(null);
    setSearchCenter(center);
    const point = rounded(center);
    try {
      const response = await fetch("/api/places/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(google
          ? { query: words, radius: nextRadius, ...point }
          : { provider: "osm", area: center ? "" : area.trim(), category: nextCategory, query: query.trim(), radius: nextRadius, ...point }),
      });
      const data = await response.json();
      if (!response.ok) {
        setNotice(t(data.error || "Search failed. Try again.", response.status === 404
          ? "Ort nicht gefunden. Ergänze Stadt oder Land."
          : "Suche nicht verfügbar. Versuche es in einer Minute erneut."));
        return;
      }
      const places = google && center ? data.places.filter((place: Place) => distanceMeters(center, place) <= nextRadius) : data.places;
      setResult(center ? { ...data, center, places } : data);
      const searched = point ?? rounded(data.center);
      if (searched) rememberCenter(searched);
    } catch {
      setNotice(t("Couldn’t reach Nearby. Check your connection and try again.", "Nearby ist nicht erreichbar. Prüfe deine Verbindung."));
    } finally {
      setBusy(false);
    }
  }, [area, category, google, query, radius, t]);

  const around = useCallback((point: Position) => {
    setArea("");
    void find(point);
  }, [find]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!busy && !locating) void find(area.trim() ? undefined : searchCenter);
  }

  function chooseRadius(value: number) {
    setRadius(value);
    if (!busy && !locating && (searchCenter || area.trim())) void find(area.trim() ? undefined : searchCenter, category, value);
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const saved = savedCenter();
    const near = saved && (!initialCenter || distanceMeters(saved, initialCenter) <= 50_000) ? saved : initialCenter;
    void (async () => {
      if (!(await locationAllowed())) {
        if (near) around(near);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => around({ lat: coords.latitude, lng: coords.longitude }),
        () => { if (near) around(near); },
      );
    })();
  }, [around, initialCenter]);

  function locate() {
    if (!navigator.geolocation || !window.isSecureContext) {
      setNotice(t("Location requires HTTPS or localhost. Enter an area to search instead.", "Standortzugriff erfordert HTTPS oder localhost. Suche stattdessen nach einem Ort."));
      return;
    }
    setLocating(true);
    setNotice("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        around({ lat: coords.latitude, lng: coords.longitude });
      },
      (error) => {
        setLocating(false);
        setNotice(error.code === 1
          ? t("Location access is off. Enter a city or allow location in your browser.", "Standortzugriff deaktiviert. Gib eine Stadt ein oder erlaube den Zugriff im Browser.")
          : t("Couldn’t get your location. Enter a neighborhood or try again.", "Standort nicht gefunden. Gib einen Ort ein oder versuche es erneut."));
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  const matches = useMemo(() => {
    const term = normalized(query.trim());
    const terms = term.split(/\s+/);
    const filtered = result.places.filter((place) => {
      if (website === "listed" && !place.website) return false;
      if (website === "missing" && place.website) return false;
      if (google) return true;
      const type = businessType(place.category);
      if (category !== "all" && type !== category) return false;
      if (!term) return true;
      const kind = CATEGORIES.find((item) => item.icon === type);
      const text = normalized(`${place.name} ${place.category} ${kind?.label} ${kind?.query} ${place.address} ${categoryName(place.category, de)} ${de && type !== "all" ? germanCategories[type] : ""}`);
      return terms.every((word) => text.includes(word));
    });
    const center = result.center;
    if (sort === "opportunity") return rankOpportunities(filtered, center).map((item) => item.place);
    if (sort === "distance" && center) filtered.sort((a, b) => comparePlacesByDistance(a, b, center));
    else if (!google && center) filtered.sort((a, b) => compareLocalPlaces(a, b, center));
    return filtered;
  }, [google, result, website, category, query, de, sort]);

  const opportunityById = useMemo(() => new Map(
    rankOpportunities(result.places, result.center).map((item) => [item.place.id, item] as const),
  ), [result.places, result.center]);
  const start = page * perPage;
  const places = useMemo(() => matches.slice(start, start + perPage), [matches, start]);
  const selected = places.find((place) => place.id === selectedId);
  const loading = busy || locating;
  const sample = result.places === initialPlaces;
  useEffect(() => { list.current?.scrollTo(0, 0); }, [places]);

  return (
    <section aria-label={t("Explore businesses", "Betriebe entdecken")} className="explore-shell mx-auto flex w-full max-w-[1600px] min-h-0 flex-1 flex-col gap-2 px-3 pb-3 md:px-6 md:pb-4">
      <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row sm:gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1 rounded-xl border hairline bg-white p-1 sm:flex-row sm:items-center">
          <label className="flex min-h-10 min-w-0 flex-1 items-center gap-2 px-3">
            <MagnifyingGlass size={18} aria-hidden="true" className="shrink-0 text-moss" />
            <span className="sr-only">{t("Business name or category", "Name oder Branche")}</span>
            <input type="search" value={query} maxLength={100} placeholder={t("Business name or category", "Name oder Branche")} disabled={loading}
              onChange={(e) => { setQuery(e.target.value); setPage(0); }}
              className="w-full min-w-0 rounded-md py-1 text-base placeholder:text-muted" />
          </label>
          <div className="flex min-w-0 flex-1 items-center gap-1 border-t hairline pt-1 sm:border-t-0 sm:pt-0">
            <label className="flex min-w-0 flex-1 items-center gap-2 px-3 sm:border-l sm:border-ink/15">
              <MapPin size={18} aria-hidden="true" className="shrink-0 text-moss" />
              <span className="sr-only">{t("City or neighborhood", "Stadt oder Stadtteil")}</span>
              <input type="search" value={area} maxLength={100} disabled={loading}
                placeholder={searchCenter ? t("Current map area", "Aktueller Kartenausschnitt") : t("City or neighborhood", "Stadt oder Stadtteil")}
                onChange={(e) => setArea(e.target.value)} className="min-w-0 flex-1 rounded-md py-1 text-base placeholder:text-muted" />
            </label>
            <button type="submit" aria-label={t("Search", "Suchen")} disabled={loading} className="btn-primary min-h-10 py-2 px-4 text-sm disabled:opacity-60 md:px-6">
              {busy ? <CircleNotch size={18} className="animate-spin" aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
              <span className="hidden lg:inline">{t("Search", "Suchen")}</span>
            </button>
          </div>
        </div>
        <button type="button" onClick={locate} disabled={loading} className="btn-quiet hidden shrink-0 bg-white px-5 text-sm disabled:opacity-60 sm:inline-flex">
          <CrosshairSimple size={18} aria-hidden="true" />{locating ? t("Locating…", "Suche…") : t("Near me", "In der Nähe")}
        </button>
        <Link href="/submit" className="btn-quiet hidden shrink-0 items-center bg-white px-5 text-sm sm:inline-flex">
          <Plus size={18} aria-hidden="true" />{t("Add a business", "Betrieb hinzufügen")}
        </Link>
      </form>
      <div className="flex flex-wrap items-center gap-2 sm:justify-between">
        <div role="group" aria-label={t("Business categories", "Branchen")} className="flex w-full min-w-0 gap-1 overflow-x-auto sm:w-auto sm:flex-1">
          {CATEGORIES.map(({ label, icon }) => {
            const Icon = icons[icon];
            return (
              <button key={icon} type="button" disabled={loading} aria-pressed={category === icon}
                onClick={() => {
                  setPage(0);
                  setCategory(icon);
                  if (google || result.notice) void find(area.trim() ? undefined : searchCenter, icon);
                }}
                className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-medium text-secondary transition-colors hover:bg-sage focus-visible:-outline-offset-4 aria-pressed:bg-sage aria-pressed:text-forest aria-pressed:inset-ring aria-pressed:inset-ring-ink/10 sm:min-h-9">
                <Icon size={18} aria-hidden="true" />{t(label, germanCategories[icon])}
              </button>
            );
          })}
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <label className="relative min-w-0 flex-1">
            <Globe size={18} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 hidden -translate-y-1/2 min-[400px]:block" />
            <select aria-label={t("Website status", "Webstatus")} value={website} onChange={(e) => { setWebsite(e.target.value); setPage(0); }}
              className="min-h-10 w-full cursor-pointer appearance-none rounded-lg sm:min-h-9 border border-ink/15 bg-white pr-7 pl-3 text-sm font-medium hover:border-moss max-[360px]:text-xs min-[400px]:pl-9">
              <option value="any">{t("Website status", "Webstatus")}</option>
              <option value="listed">{t("With website", "Mit Website")}</option>
              <option value="missing">{t("No site listed", "Ohne Eintrag")}</option>
            </select>
            <CaretDown size={18} aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2" />
          </label>
          <button type="button" onClick={locate} disabled={loading} className="btn-quiet min-h-10 shrink-0 bg-white px-2 py-1 text-sm sm:hidden">
            <CrosshairSimple size={18} aria-hidden="true" className="hidden min-[370px]:inline" />{locating ? t("Locating…", "Suche…") : t("Near me", "In der Nähe")}
          </button>
          <button type="button" onClick={() => setShowMap(!showMap)} className="btn-quiet min-h-10 shrink-0 bg-white px-2 py-1 text-sm lg:hidden">
            {showMap ? <><ListBullets size={18} aria-hidden="true" className="hidden min-[370px]:inline" />{t("List", "Liste")}</> : <><MapTrifold size={18} aria-hidden="true" className="hidden min-[370px]:inline" />{t("Map", "Karte")}</>}
          </button>
          <Link href="/submit" aria-label={t("Add a business", "Betrieb hinzufügen")} className="btn-quiet min-h-10 shrink-0 bg-white px-2 py-1 text-sm sm:hidden">
            <Plus size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>
      {notice && (
        <div role="alert" className="flex items-center justify-between gap-2 rounded-xl bg-sand px-4 py-2 text-sm">
          <span>{notice}{result.places.length > 0 && (sample ? t(" Showing the Đà Nẵng sample.", " Beispiel aus Đà Nẵng.") : t(" Showing previous results.", " Vorherige Ergebnisse werden angezeigt."))}</span>
          <button type="button" className="grid size-9 shrink-0 place-items-center" aria-label={t("Dismiss message", "Hinweis schließen")} onClick={() => setNotice("")}><X size={18} /></button>
        </div>
      )}
      {!loading && !notice && !google && result.notice && <p role="status" className="px-2 text-sm text-secondary">{t(result.notice, "Eingeschränkte Ergebnisse. Wähle eine andere Branche oder suche erneut.")}</p>}
      <div className="grid min-h-[312px] flex-1 grid-cols-[minmax(0,1fr)] overflow-hidden rounded-2xl border hairline bg-white lg:grid-cols-[minmax(370px,32%)_1fr]">
        <div className={`min-h-0 flex-col border-ink/10 lg:flex lg:border-r ${showMap ? "hidden" : "flex"}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/10 px-4 py-3">
            <h1 aria-live="polite" className="font-display text-xl font-medium">
              {loading ? t("Looking around…", "Suche läuft…") : !google || !sample ? `${matches.length} ${matches.length === 1 ? t("business", "Betrieb") : t("businesses", "Betriebe")}` : t("Find a business", "Betrieb finden")}
            </h1>
            <div className="flex items-center gap-3">
              {!google && <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="text-xs text-muted hover:underline">{sample ? t("Sample · Dec 2026", "Beispiel · Dez. 2026") : `${radius / 1000} km`} · © OSM</a>}
              <label className="relative">
                <select aria-label={t("Sort businesses", "Betriebe sortieren")} value={sort} disabled={loading}
                  onChange={(e) => { setSort(e.target.value as SortMode); setPage(0); }}
                  className="min-h-9 cursor-pointer appearance-none rounded-lg border border-ink/15 bg-white pr-7 pl-3 text-sm font-medium hover:border-moss">
                  <option value="map">{t("Map order", "Kartenreihenfolge")}</option>
                  <option value="distance">{t("Distance", "Entfernung")}</option>
                  <option value="opportunity">{t("Best first prospects", "Beste Chancen zuerst")}</option>
                </select>
                <CaretDown size={18} aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2" />
              </label>
              <label className="relative">
                <select aria-label={t("Search radius", "Suchradius")} value={radius} disabled={loading} onChange={(e) => chooseRadius(Number(e.target.value))}
                  className="min-h-9 cursor-pointer appearance-none rounded-lg border border-ink/15 bg-white pr-7 pl-3 text-sm font-medium hover:border-moss">
                  {RADII.map((meters) => <option key={meters} value={meters}>{meters / 1000} km</option>)}
                </select>
                <CaretDown size={18} aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2" />
              </label>
            </div>
          </div>
          {sort === "opportunity" && <p className="border-b border-ink/10 bg-mist px-4 py-2 text-xs text-secondary">
            {t(
              `Transparent triage, not a quality prediction: no website +${OPPORTUNITY_WEIGHTS.noWebsite} · no hours +${OPPORTUNITY_WEIGHTS.noHours} · no chain tag +${OPPORTUNITY_WEIGHTS.noChainTag} · distance up to +${OPPORTUNITY_WEIGHTS.distance}. Unknown signals add 0.`,
              `Transparente Auswahl, keine Qualitätsprognose: keine Website +${OPPORTUNITY_WEIGHTS.noWebsite} · keine Öffnungszeiten +${OPPORTUNITY_WEIGHTS.noHours} · keine Kettenmarkierung +${OPPORTUNITY_WEIGHTS.noChainTag} · Entfernung bis zu +${OPPORTUNITY_WEIGHTS.distance}. Unbekannte Angaben geben 0 Punkte.`,
            )}
          </p>}
          {loading ? (
            <div className="grid flex-1 place-items-center" role="status"><CircleNotch size={18} className="animate-spin text-moss" /><span className="sr-only">{t("Looking for local businesses", "Suche nach Betrieben")}</span></div>
          ) : places.length ? (
            <>
              <ul ref={list} className="min-h-0 flex-1 divide-y divide-ink/10 overflow-y-auto overscroll-contain">
                {places.map((place, index) => {
                  const photo = place.photoName && mapsApiKey ? placePhotoUrl(place.photoName, mapsApiKey) : null;
                  const meters = result.center ? distanceMeters(result.center, place) : null;
                  const opportunity = opportunityById.get(place.id);
                  return (
                    <li key={place.id}>
                      <button type="button" onClick={() => setSelectedId(place.id)} aria-haspopup="dialog"
                        onMouseEnter={() => setHighlighted(place.id)} onMouseLeave={() => setHighlighted(null)}
                        onFocus={() => setHighlighted(place.id)} onBlur={() => setHighlighted(null)}
                        className="group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-mist focus-visible:bg-sage focus-visible:-outline-offset-4">
                        <span className={`grid size-8 shrink-0 place-items-center self-start rounded-full text-sm font-medium ${place.website ? "bg-forest text-white" : "bg-missing text-ink"}`}>
                          {index + 1}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="truncate font-display text-lg leading-6 font-medium" title={place.name}>{place.name}</span>
                            {meters !== null && <span className="shrink-0 text-xs text-muted">
                              {edition === "us" || edition === "uk"
                                ? `${(meters / 1609.344).toFixed(2)} mi`
                                : meters >= 1000 ? `${(meters / 1000).toLocaleString(de ? "de" : "en", { maximumFractionDigits: 1 })} km` : `${meters} m`}
                            </span>}
                          </span>
                          <span className="flex items-center gap-2 text-sm text-secondary">
                            <span className="truncate">{categoryName(place.category, de)}{place.address !== "Address not provided" && ` · ${place.address}`}</span>
                          </span>
                          {(place.rating !== null || place.openNow !== null) && <span className="flex flex-wrap gap-2 text-xs text-muted">
                            {place.rating !== null && <span className="inline-flex items-center gap-1"><Star size={18} />{place.rating.toFixed(1)} {place.reviewCount !== null && `(${place.reviewCount})`}</span>}
                            {place.openNow !== null && <span>{place.openNow ? t("Open now", "Geöffnet") : t("Closed now", "Geschlossen")}</span>}
                          </span>}
                          <span className="flex flex-wrap items-center gap-2 text-xs font-medium">
                            {place.source === "community" && <span className="rounded-full bg-sage px-2 py-0.5 text-forest">{t("Community submitted", "Von der Community")}</span>}
                            {place.website ? <span className="inline-flex items-center gap-2 text-moss"><Globe size={18} aria-hidden="true" />{t("Website listed", "Website angegeben")}</span>
                              : <span className="inline-flex items-center gap-2 text-[#855413]"><GlobeX size={18} aria-hidden="true" />{t("No website listed", "Keine Website angegeben")}</span>}
                            {drafts[place.id] && <span className="text-moss">{t("· Draft", "· Entwurf")}</span>}
                          </span>
                          {sort === "opportunity" && opportunity && <span className="flex flex-wrap items-center gap-1 pt-1 text-[11px] font-medium">
                            <span className="rounded-full bg-forest px-2 py-0.5 text-white" title={t("Opportunity score out of 100", "Chancenbewertung von 0 bis 100")}>{opportunity.score}/100</span>
                            {opportunity.reasons.map((reason) => <span key={reason.id} className={`rounded-full px-2 py-0.5 ${reason.points ? "bg-sage text-forest" : "bg-mist text-secondary"}`}>
                              {reasonLabel(reason, de)} · +{reason.points}
                            </span>)}
                          </span>}
                        </span>
                        {photo && <Image src={photo} alt="" width={44} height={44} unoptimized className="size-11 rounded-lg object-cover" />}
                        <CaretRight size={18} className="shrink-0 text-muted group-hover:text-moss" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
              {matches.length > perPage && (
                <div className="flex items-center justify-between border-t border-ink/10 px-5 py-2 text-sm">
                  <span>{start + 1}–{start + places.length} {t("of", "von")} {matches.length}</span>
                  <div className="flex gap-2">
                    <button type="button" aria-label={t("Previous businesses", "Vorherige Betriebe")} disabled={!page} onClick={() => setPage(page - 1)} className="grid size-10 place-items-center rounded-lg border hairline hover:bg-sage disabled:opacity-35"><ArrowLeft size={18} /></button>
                    <button type="button" aria-label={t("Next businesses", "Weitere Betriebe")} disabled={start + perPage >= matches.length} onClick={() => setPage(page + 1)} className="grid size-10 place-items-center rounded-lg border hairline hover:bg-sage disabled:opacity-35"><ArrowRight size={18} /></button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="p-6 text-secondary">
              {result.places.length ? (
                <><p>{t("No businesses match these filters.", "Keine passenden Betriebe gefunden.")}</p>
                  <button type="button" className="btn-quiet mt-4 text-sm" onClick={() => { setWebsite("any"); setQuery(""); setCategory("all"); }}>{t("Clear filters", "Filter zurücksetzen")}</button></>
              ) : <p>{(!google || !sample) && !notice ? t("No businesses found here. Try another neighborhood.", "Keine Betriebe gefunden. Versuche es in einem anderen Stadtteil.") : t("Enter a city or choose Near me to find businesses.", "Gib eine Stadt ein oder wähle „In der Nähe“.")}</p>}
            </div>
          )}
        </div>
        <div className={`relative isolate min-h-0 bg-sage lg:block ${showMap ? "block" : "hidden"}`}>
          {google ? (
            <GoogleBusinessMap apiKey={mapsApiKey} mapId={mapsMapId} places={places} searchCenter={result.center} selectedId={highlighted ?? selectedId} onSelect={setSelectedId} />
          ) : (
            <OpenMap center={result.center ?? DEFAULT_CENTER} places={places} highlighted={highlighted} onSelect={setSelectedId} onSearch={around} busy={loading} />
          )}
          {loading && <div className="absolute inset-0 z-[1001] grid place-items-center bg-mist/65"><CircleNotch size={18} className="animate-spin text-forest" aria-label={t("Loading businesses", "Betriebe werden geladen")} /></div>}
        </div>
      </div>
      {selected && (
        <BusinessReview key={selected.id} place={selected} draft={drafts[selected.id]}
          onChange={(draft) => setDrafts((current) => ({ ...current, [selected.id]: draft }))}
          onClose={() => setSelectedId(null)} />
      )}
    </section>
  );
}
