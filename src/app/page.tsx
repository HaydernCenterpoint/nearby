import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { Landing } from "@/components/landing";

export default function Home() {
  return (
    <main className="atlas-home">
      <Landing>
        <Suspense fallback={<div className="h-20" />}><SiteHeader /></Suspense>
      </Landing>
    </main>
  );
}
