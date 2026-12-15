import { useEdition } from "@/components/edition";
import { useEffect } from "react";
import { CircleNotch, WarningCircle } from "@phosphor-icons/react";
import { DEFAULT_CENTER, type Place, type Position } from "@/lib/places";
import {
  APIProvider,
  AdvancedMarker,
  ColorScheme,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMap,
  APILoadingStatus,
} from "@vis.gl/react-google-maps";

export default function GoogleBusinessMap({ apiKey, ...props }: { apiKey: string } & Parameters<typeof MapCanvas>[0]) {
  return (
    <APIProvider apiKey={apiKey} libraries={["places", "marker"]}>
      <MapCanvas {...props} />
    </APIProvider>
  );
}

function MapCanvas({ places, selectedId, onSelect, searchCenter, mapId }: { places: Place[]; selectedId: string | null; onSelect: (id: string) => void; searchCenter: Position | null; mapId: string }) {
  const { t } = useEdition();
  const loading = useApiLoadingStatus();
  return (
    <>
      <GoogleMap
        mapId={mapId}
        defaultCenter={DEFAULT_CENTER}
        defaultZoom={14}
        colorScheme={ColorScheme.LIGHT}
        gestureHandling="greedy"
        disableDefaultUI={false}
        streetViewControl={false}
        className="absolute inset-0 size-full"
      >
        <MapCamera places={places} searchCenter={searchCenter} />
        {searchCenter && <AdvancedMarker position={searchCenter} zIndex={20} title={t("Your search center", "Suchmittelpunkt")}><Pin background="#142a24" borderColor="#fdfcf7" glyphColor="#fdfcf7" /></AdvancedMarker>}
        {places.map((place, index) => (
          <AdvancedMarker key={place.id} position={{ lat: place.lat, lng: place.lng }} title={place.name} onClick={() => onSelect(place.id)} zIndex={selectedId === place.id ? 50 : 10}>
            <Pin glyphText={String(index + 1)} background={place.website ? "#0d3b2e" : "#f6c16b"} borderColor="#fdfcf7" glyphColor={place.website ? "#fdfcf7" : "#142a24"} scale={selectedId === place.id ? 1.2 : 1} />
          </AdvancedMarker>
        ))}
      </GoogleMap>
      {loading === APILoadingStatus.LOADING && <div className="absolute inset-0 grid place-items-center bg-sage"><span className="inline-flex items-center gap-2 text-sm font-medium text-forest"><CircleNotch size={18} className="animate-spin" aria-hidden="true" />{t("Loading the map", "Karte wird geladen")}</span></div>}
      {loading === APILoadingStatus.FAILED && <div role="alert" className="absolute inset-0 grid place-items-center bg-sage p-6 text-center"><div className="max-w-[32ch]"><WarningCircle size={18} className="mx-auto text-muted" aria-hidden="true" /><p className="mt-3 font-display text-2xl font-semibold">{t("The map could not load.", "Karte nicht verfügbar.")}</p><p className="mt-2 text-sm leading-relaxed text-secondary">{t("Check that the browser key is allowed for Maps JavaScript API and that billing is enabled on the Google Cloud project.", "Prüfe, ob der Browserschlüssel für die Maps JavaScript API zugelassen und die Abrechnung aktiviert ist.")}</p></div></div>}
    </>
  );
}

function MapCamera({ places, searchCenter }: { places: Place[]; searchCenter: Position | null }) {
  const map = useMap();
  useEffect(() => {
    if (!map || !searchCenter) return;
    map.panTo(searchCenter);
    map.setZoom(12);
  }, [map, searchCenter]);
  useEffect(() => {
    if (!map || places.length === 0) return;
    if (places.length === 1) {
      map.panTo({ lat: places[0].lat, lng: places[0].lng });
      map.setZoom(16);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    for (const place of places) bounds.extend({ lat: place.lat, lng: place.lng });
    map.fitBounds(bounds, { top: 56, right: 56, bottom: 80, left: 56 });
  }, [map, places]);
  return null;
}
