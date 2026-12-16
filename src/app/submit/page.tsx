import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";
import { SubmitBusinessForm } from "@/components/map/submit-business-form";

export const metadata = { title: "Add a business | Nearby" };
export const instant = process.env.NEARBY_CLOUDFLARE === "1" ? undefined : false;

export default async function SubmitPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in?next=/submit");

  return (
    <main className="min-h-dvh">
      <SiteHeader />
      <section className="mx-auto w-full max-w-[860px] px-5 pt-10 pb-24 md:px-10 md:pt-16">
        <p className="text-sm font-medium text-moss">Community listing</p>
        <h1 className="mt-2 font-display text-5xl leading-[0.98] font-semibold tracking-[-0.045em] md:text-6xl">Add a business nearby</h1>
        <p className="mt-4 max-w-[62ch] text-lg leading-relaxed text-secondary">Know a local business that isn’t on the map? Add its public details so you can review its website or plan a first site.</p>
        <div className="mt-8"><SubmitBusinessForm /></div>
      </section>
    </main>
  );
}
