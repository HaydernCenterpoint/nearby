import { useEdition } from "@/components/edition";
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { DEFAULT_CENTER, type Place, type Position } from "@/lib/places";
import styles from "./open-map.module.css";

type Props = {
  center: Position;
  places: Place[];
  highlighted: string | null;
  onSelect: (id: string) => void;
  onSearch: (point: Position) => void;
  busy: boolean;
  picking?: boolean;
  onPickPoint?: (point: Position) => void;
  onCancelPick?: () => void;
};

const TILE_URL = process.env.NEXT_PUBLIC_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION = process.env.NEXT_PUBLIC_TILE_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>';

export default function OpenMap({ center, places, highlighted, onSelect, onSearch, busy, picking = false, onPickPoint, onCancelPick }: Props) {
  const { t } = useEdition();
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markers = useRef(new Map<string, L.Marker>());
  const pickHandler = useRef(onPickPoint);
  const [moved, setMoved] = useState(false);
  const [tileError, setTileError] = useState(false);

  useEffect(() => { pickHandler.current = onPickPoint; }, [onPickPoint]);

  useEffect(() => {
    const view = L.map(container.current!, { zoomControl: false, attributionControl: false, zoomSnap: 0.25 });
    map.current = view;
    view.setView(DEFAULT_CENTER, 15);
    L.control.attribution({ prefix: false }).addTo(view);
    L.control.zoom({ position: "bottomright" }).addTo(view);
    L.tileLayer(TILE_URL, {
      attribution: TILE_ATTRIBUTION,
      maxZoom: 19,
    }).on("tileerror", () => setTileError(true)).on("tileload", () => setTileError(false)).addTo(view);
    view.on("dragend", () => setMoved(true));
    const observer = new ResizeObserver(() => view.invalidateSize());
    observer.observe(container.current!);
    return () => {
      observer.disconnect();
      view.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const view = map.current!;
    const layer = L.layerGroup().addTo(view);
    const pins = markers.current;
    L.circleMarker(center, { radius: 7, color: "white", fillColor: "#2679e8", weight: 3, fillOpacity: 1 })
      .bindTooltip("Search center").addTo(layer);
    const bounds = L.latLngBounds([center]);
    places.forEach((place, index) => {
      const point = { lat: place.lat, lng: place.lng };
      bounds.extend(point);
      const icon = L.divIcon({
        className: `${styles.pin} ${place.website ? styles.site : styles.missing}`,
        html: `<span>${index + 1}</span>`,
        iconSize: [34, 34], iconAnchor: [17, 37],
      });
      const label = document.createElement("span");
      label.textContent = place.name;
      const marker = L.marker(point, { icon, title: place.name, riseOnHover: true })
        .bindTooltip(label, { direction: "top", offset: [0, -38] })
        .on("click", () => onSelect(place.id)).addTo(layer);
      pins.set(place.id, marker);
    });
    function frameResults() {
      if (view.getSize().x === 0) return;
      view.fitBounds(bounds, { padding: [30, 48], maxZoom: places.length ? 18 : 15, animate: false });
      setMoved(false);
    }
    const observer = new ResizeObserver(frameResults);
    observer.observe(container.current!);
    return () => {
      observer.disconnect();
      layer.remove();
      pins.clear();
    };
  }, [center, places, onSelect]);

  useEffect(() => {
    const view = map.current;
    if (!view || !picking) return;
    const el = view.getContainer();
    const prevCursor = el.style.cursor;
    el.style.cursor = "crosshair";
    const handleClick = (event: L.LeafletMouseEvent) => {
      pickHandler.current?.({ lat: event.latlng.lat, lng: event.latlng.lng });
    };
    view.on("click", handleClick);
    return () => {
      el.style.cursor = prevCursor;
      view.off("click", handleClick);
    };
  }, [picking]);

  useEffect(() => {
    if (!highlighted) return;
    const marker = markers.current.get(highlighted);
    if (!marker) return;
    const el = marker.getElement();
    el?.classList.add(styles.pinActive);
    marker.setZIndexOffset(1000).openTooltip();
    return () => {
      el?.classList.remove(styles.pinActive);
      marker.setZIndexOffset(0).closeTooltip();
    };
  }, [highlighted, places]);

  return (
    <>
      <div className={styles.map} ref={container} aria-label={t("Business map", "Karte der Betriebe")} />
      {picking && (
        <div role="status" className="search-area-pop absolute top-4 left-1/2 z-[1001] flex -translate-x-1/2 items-center gap-3 rounded-xl bg-forest px-4 py-2.5 text-sm font-medium whitespace-nowrap text-white shadow-lg">
          <span>{t("Tap the map to pick a spot", "Auf die Karte tippen, um einen Ort zu wählen")}</span>
          <button type="button" onClick={onCancelPick} className="rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold transition-colors hover:bg-white/25">
            {t("Cancel", "Abbrechen")}
          </button>
        </div>
      )}
      {tileError && <p role="status" className="absolute inset-x-4 bottom-6 z-[1000] rounded-lg bg-white p-3 text-sm">{t("The map couldn’t load. Select a business in the list.", "Karte nicht verfügbar. Wähle einen Betrieb aus der Liste.")}</p>}
      {moved && !picking && (
        <button type="button" className="search-area-pop absolute top-4 left-1/2 z-[1000] inline-flex min-h-11 -translate-x-1/2 items-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold whitespace-nowrap shadow-md transition-[background-color,box-shadow,scale] duration-200 hover:bg-sage hover:shadow-lg active:scale-95" disabled={busy}
          onClick={() => {
            const { lat, lng } = map.current!.getCenter();
            onSearch({ lat, lng });
          }}>
          <MagnifyingGlass size={18} aria-hidden="true" /> {t("Search this area", "Hier suchen")}
        </button>
      )}
    </>
  );
}
