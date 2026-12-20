import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/components/auth/sign-in-form";

export const metadata = { title: "Sign in | Nearby" };
export const instant = false;

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = (await searchParams).next;
  const destination = next === "/submit" || next === "/map" ? next : "/account";
  const session = await auth.api.getSession({ headers: await headers() });
  if (session) redirect(destination);
  const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  const isProdOrigin = process.env.NODE_ENV === "production" || Boolean(process.env.BETTER_AUTH_URL?.startsWith("https://"));
  const emailEnabled = Boolean(process.env.RESEND_API_KEY) || !isProdOrigin;

  return (
    <AuthShell>
      <SignInForm googleEnabled={googleEnabled} emailEnabled={emailEnabled} destination={destination} />
    </AuthShell>
  );
}
