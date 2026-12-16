import Database from "better-sqlite3";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import { mkdirSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { getCloudflareContext } from "@opennextjs/cloudflare";

function openDatabase() {
  const configured = process.env.DATABASE_PATH || "app.db";
  const file = isAbsolute(configured) ? configured : join(/*turbopackIgnore: true*/ process.cwd(), "data", configured);
  mkdirSync(dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  return db;
}

const googleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

async function sendSignInCode({ email, otp }: { email: string; otp: string }) {
  if (process.env.NODE_ENV !== "production") {
    console.info(`[auth] Sign-in code for ${email}: ${otp}`);
  }
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    if (process.env.NODE_ENV === "production") throw new Error("RESEND_API_KEY is not set");
    return;
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || "Nearby <onboarding@resend.dev>",
      to: [email],
      subject: "Your sign-in code",
      html: `<p>Your sign-in code is <strong style="font-size:24px;letter-spacing:4px">${otp}</strong></p><p>It expires in 10 minutes. If you did not request it, ignore this email.</p>`,
    }),
  });
  if (!response.ok) throw new Error(`Email provider rejected the message (${response.status})`);
}

function createAuth() {
  const d1 = (() => {
    try { return (getCloudflareContext().env as { DB?: unknown }).DB; } catch { return undefined; }
  })();
  return betterAuth({
    database: (d1 as ReturnType<typeof openDatabase> | undefined) ?? openDatabase(),
    secret: process.env.BETTER_AUTH_SECRET || (process.env.NODE_ENV === "production" ? undefined : "dev-only-secret-change-before-deploying-0000"),
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
    socialProviders: googleConfigured
      ? { google: { clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET! } }
      : {},
    account: { accountLinking: { enabled: true, trustedProviders: ["google"] } },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 600,
        storeOTP: "hashed",
        rateLimit: { window: 60, max: 5 },
        sendVerificationOTP: async (data) => {
          if (data.type === "sign-in") await sendSignInCode(data);
        },
      }),
      nextCookies(),
    ],
  });
}

export const googleEnabled = googleConfigured;
export const auth = createAuth();
