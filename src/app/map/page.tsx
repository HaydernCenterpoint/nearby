import { Suspense } from "react";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { connection } from "next/server";
import { SiteHeader } from "@/components/site-header";
import { ExploreMap } from "@/components/map/explore-map";
import daNang from "@/lib/da-nang.json";
import { openPlace } from "@/lib/open-places";
import { networkCenter, type Position } from "@/lib/places";
import { listPublicSubmissions } from "@/lib/submission-store";
import { submissionToPlace } from "@/lib/submissions";

export const metadata = {
  title: "Explore businesses | Nearby",
  description: "Find businesses nearby, review their websites and prepare a personal proposal.",
};
export const instant = false;

function approximateCenter(): Position | null {
  try {
    return networkCenter(getCloudflareContext().cf);
  } catch {
    return null;
  }
}

export default async function MapPage() {
  await connection();
  const mapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";
  const mapsMapId = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || "";
  const google = mapsApiKey && mapsMapId && process.env.GOOGLE_MAPS_SERVER_API_KEY;
  const communityPlaces = (await listPublicSubmissions()).map(submissionToPlace);
  const initialPlaces = google ? communityPlaces : [...communityPlaces, ...daNang.map(openPlace).filter((place) => place !== null)];
  return (
    <main className="map-page flex h-dvh min-h-[600px] flex-col sm:min-h-[512px]">
      <Suspense fallback={<div className="h-14" />}>
        <SiteHeader exploring />
      </Suspense>
      <ExploreMap mapsApiKey={google ? mapsApiKey : ""} mapsMapId={mapsMapId} initialPlaces={initialPlaces} initialCenter={approximateCenter()} />
    </main>
  );
}
