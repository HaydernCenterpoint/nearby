import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth, googleEnabled } from "@/lib/auth";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/components/auth/sign-in-form";

export const metadata = { title: "Sign in | Nearby" };
export const instant = process.env.NEARBY_CLOUDFLARE === "1" ? undefined : false;

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = (await searchParams).next;
  const destination = next === "/submit" ? "/submit" : "/account";
  const session = await auth.api.getSession({ headers: await headers() });
  if (session) redirect(destination);

  return (
    <AuthShell>
      <SignInForm googleEnabled={googleEnabled} destination={destination} />
    </AuthShell>
  );
}
