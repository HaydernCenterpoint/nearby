import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth, googleEnabled } from "@/lib/auth";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/components/auth/sign-in-form";

export const metadata = { title: "Sign in | Nearby" };
export const instant = false;

export default async function SignInPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (session) redirect("/account");

  return (
    <AuthShell>
      <SignInForm googleEnabled={googleEnabled} />
    </AuthShell>
  );
}
