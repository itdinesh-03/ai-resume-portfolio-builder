import { getCurrentSession } from "@/lib/auth";
import {
  getOwnedPortfolio,
  normalizePortfolioConfig,
  publishPortfolio,
} from "@/lib/portfolio/server";
import { getUserSubscription, hasProAccess } from "@/lib/billing";

const MAX_REQUEST_BYTES = 4_000_000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return Response.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const portfolio = await getOwnedPortfolio(session.user.id);
    const subscription = await getUserSubscription(session.user.id);
    return Response.json(
      { portfolio, isPro: hasProAccess(subscription) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not load portfolio settings:", error);
    return Response.json({ error: "Could not load portfolio settings." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return Response.json({ error: "Authentication required." }, { status: 401 });
  }
  const subscription = await getUserSubscription(session.user.id);
  if (!hasProAccess(subscription)) {
    return Response.json(
      { error: "Portfolio publishing is available on the Pro plan.", code: "PRO_REQUIRED" },
      { status: 403 },
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_REQUEST_BYTES) {
    return Response.json({ error: "Portfolio data is too large to publish." }, { status: 413 });
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return Response.json({ error: "Could not read the portfolio data." }, { status: 400 });
  }
  if (new TextEncoder().encode(rawBody).byteLength > MAX_REQUEST_BYTES) {
    return Response.json({ error: "Portfolio data is too large to publish." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Request must contain valid JSON." }, { status: 400 });
  }

  const configInput = isRecord(body) && isRecord(body.config) ? body.config : null;
  if (!configInput || !Array.isArray(configInput.resumes) || configInput.resumes.length > 1) {
    return Response.json({ error: "Select no more than one featured resume." }, { status: 400 });
  }
  const config = normalizePortfolioConfig(configInput);
  if (!config) {
    return Response.json({ error: "Portfolio settings or content are invalid." }, { status: 400 });
  }

  try {
    const portfolio = await publishPortfolio(session.user.id, config);
    return Response.json({ portfolio }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not publish portfolio:", error);
    return Response.json({ error: "Could not publish portfolio. Please try again." }, { status: 503 });
  }
}
