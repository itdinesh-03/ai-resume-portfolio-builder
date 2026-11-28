import "server-only";

import { betterAuth } from "better-auth";
import { headers } from "next/headers";
import { db } from "@/lib/db";

const authSecret = process.env.AUTH_SECRET ?? process.env.AUTH_SECRET;
if (!authSecret || authSecret.length < 32) {
  throw new Error("Set AUTH_SECRET to a random value at least 32 characters long.");
}

const baseURL =
  process.env.AUTH_URL ??
  process.env.AUTH_URL ??
  process.env.NEXT_PUBLIC_APP_URL ??
  "http://localhost:3000";

export const auth = betterAuth({
  database: db,
  secret: authSecret,
  baseURL,
  trustedOrigins: [baseURL],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
});

export async function getCurrentSession() {
  return auth.api.getSession({ headers: await headers() });
}
