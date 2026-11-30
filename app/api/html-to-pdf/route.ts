import { lookup } from "node:dns/promises";
import { existsSync } from "node:fs";
import { isIP } from "node:net";
import puppeteer from "puppeteer-core";
import { getCurrentSession } from "@/lib/auth";

export const maxDuration = 60;

const MAX_HTML_BYTES = 2 * 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_HTML_BYTES * 6 + 1024;
const RENDER_TIMEOUT_MS = 30_000;
const A4_WIDTH_PX = (210 * 96) / 25.4;
const A4_HEIGHT_PX = (297 * 96) / 25.4;
const PDF_VIEWPORT_WIDTH = Math.round(A4_WIDTH_PX);
const MARGIN_VALUE_PATTERN = /^\d{1,2}(\.\d)?mm$/;

type PdfMargins = { top: string; right: string; bottom: string; left: string };

const isPdfMargins = (value: unknown): value is PdfMargins => {
  if (typeof value !== "object" || value === null) return false;
  const margins = value as Record<string, unknown>;
  return ["top", "right", "bottom", "left"].every((side) =>
    typeof margins[side] === "string" && MARGIN_VALUE_PATTERN.test(margins[side]),
  );
};

const isPrivateAddress = (address: string) => {
  if (isIP(address) === 4) {
    const [first, second, third] = address.split(".").map(Number);
    return (
      first === 0 ||
      first === 10 ||
      first === 127 ||
      first >= 224 ||
      (first === 100 && second >= 64 && second <= 127) ||
      (first === 169 && second === 254) ||
      (first === 172 && second >= 16 && second <= 31) ||
      (first === 192 && (second === 0 || second === 168)) ||
      (first === 198 &&
        (second === 18 || second === 19 || (second === 51 && third === 100))) ||
      (first === 203 && second === 0 && third === 113)
    );
  }

  if (isIP(address) === 6) {
    const normalized = address.toLowerCase();
    return (
      (!normalized.startsWith("2") && !normalized.startsWith("3")) ||
      normalized.startsWith("2001:db8:") ||
      normalized.startsWith("2001:0:") ||
      normalized.startsWith("2002:")
    );
  }

  return true;
};

const findBrowserExecutable = () => {
  const candidates = [
    process.env.CHROME_EXECUTABLE_PATH,
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
    "/snap/bin/chromium",
  ].filter((path): path is string => Boolean(path));

  return candidates.find((path) => existsSync(path));
};

const canLoadResource = async (rawUrl: string) => {
  if (rawUrl.startsWith("data:") || rawUrl.startsWith("blob:")) return true;

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return false;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return false;

  const hostname = url.hostname
    .replace(/^\[|\]$/g, "")
    .replace(/\.$/, "")
    .toLowerCase();
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    return false;
  }

  try {
    const addresses = isIP(hostname)
      ? [{ address: hostname }]
      : await lookup(hostname, { all: true, verbatim: true });

    return addresses.length > 0 && addresses.every(({ address }) => !isPrivateAddress(address));
  } catch {
    return false;
  }
};

export async function POST(request: Request) {
  if (!(await getCurrentSession())) {
    return Response.json({ error: "Authentication required." }, { status: 401 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_REQUEST_BYTES) {
    return Response.json({ error: "HTML file is too large (maximum 2 MB)." }, { status: 413 });
  }

  let body: unknown;
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_REQUEST_BYTES) {
      return Response.json({ error: "HTML file is too large (maximum 2 MB)." }, { status: 413 });
    }
    body = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Request must contain valid JSON." }, { status: 400 });
  }

  const html = typeof body === "object" && body !== null && "html" in body
    ? body.html
    : undefined;
  if (typeof html !== "string" || !html.trim()) {
    return Response.json({ error: "Provide non-empty HTML to convert." }, { status: 400 });
  }
  if (new TextEncoder().encode(html).byteLength > MAX_HTML_BYTES) {
    return Response.json({ error: "HTML file is too large (maximum 2 MB)." }, { status: 413 });
  }

  // Optional margin for HTML without an explicit CSS @page margin.
  const requestedMargin =
    typeof body === "object" && body !== null && "margin" in body ? body.margin : undefined;
  if (
    requestedMargin !== undefined &&
    !(typeof requestedMargin === "string" && MARGIN_VALUE_PATTERN.test(requestedMargin)) &&
    !isPdfMargins(requestedMargin)
  ) {
    return Response.json(
      { error: 'margin must look like "14mm" or provide top, right, bottom, and left margins.' },
      { status: 400 },
    );
  }
  const defaultMargins: PdfMargins = { top: "0mm", right: "0mm", bottom: "0mm", left: "0mm" };
  const pageMargins: PdfMargins = typeof requestedMargin === "string"
    ? {
        top: requestedMargin,
        right: requestedMargin,
        bottom: requestedMargin,
        left: requestedMargin,
      }
    : isPdfMargins(requestedMargin)
      ? requestedMargin
      : defaultMargins;

  const executablePath = findBrowserExecutable();
  if (!executablePath) {
    return Response.json(
      { error: "Chromium is required. Set CHROME_EXECUTABLE_PATH to its executable." },
      { status: 503 },
    );
  }

  let browser: Awaited<ReturnType<typeof puppeteer.launch>> | undefined;
  try {
    browser = await puppeteer.launch({
      executablePath,
      headless: true,
      args: ["--disable-dev-shm-usage"],
    });

    const page = await browser.newPage();
    page.setDefaultNavigationTimeout(RENDER_TIMEOUT_MS);
    await page.setViewport({ width: PDF_VIEWPORT_WIDTH, height: 900, deviceScaleFactor: 1 });
    await page.setJavaScriptEnabled(false);
    await page.setRequestInterception(true);
    page.on("request", async (resourceRequest) => {
      try {
        if (await canLoadResource(resourceRequest.url())) {
          await resourceRequest.continue();
        } else {
          await resourceRequest.abort("blockedbyclient");
        }
      } catch {
        if (!resourceRequest.isInterceptResolutionHandled()) {
          await resourceRequest.abort("failed");
        }
      }
    });

    await page.emulateMediaType("print");
    await page.setContent(html, {
      waitUntil: "load",
      timeout: RENDER_TIMEOUT_MS,
    });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    const printLayout = await page.evaluate(({ a4Width, a4Height }) => {
      let hasExplicitPageSize = false;
      let allExplicitPageSizesAreA4 = true;
      let hasConsistentOrientation = true;
      let explicitPageLandscape: boolean | undefined;
      let landscape = false;

      const inspectRules = (rules: CSSRuleList) => {
        for (const rule of Array.from(rules)) {
          const cssText = rule.cssText.trimStart();
          if (cssText.toLowerCase().startsWith("@page")) {
            const size = cssText.match(/\bsize\s*:\s*([^;}]+)/i)?.[1]?.toLowerCase() ?? "";
            if (size) {
              hasExplicitPageSize = true;
              const isPortraitA4 =
                /\ba4\b/.test(size) || /\b210mm\s+297mm\b/.test(size);
              const isLandscapeA4 = /\b297mm\s+210mm\b/.test(size);
              const isA4 = isPortraitA4 || isLandscapeA4;
              const pageLandscape = size.includes("landscape") || isLandscapeA4;

              if (!isA4) {
                allExplicitPageSizesAreA4 = false;
              } else if (
                explicitPageLandscape !== undefined &&
                explicitPageLandscape !== pageLandscape
              ) {
                hasConsistentOrientation = false;
              } else {
                explicitPageLandscape = pageLandscape;
              }
            }
          }

          if ("cssRules" in rule) {
            inspectRules((rule as CSSGroupingRule).cssRules);
          }
        }
      };

      for (const styleSheet of Array.from(document.styleSheets)) {
        try {
          inspectRules(styleSheet.cssRules);
        } catch {
          // Cross-origin stylesheets are not readable through CSSOM.
        }
      }

      const hasA4Sheet = Array.from(document.querySelectorAll("body *")).some((element) => {
        const bounds = element.getBoundingClientRect();
        const isPortrait =
          Math.abs(bounds.width - a4Width) < 2 &&
          Math.abs(bounds.height - a4Height) < 2;
        const isLandscape =
          Math.abs(bounds.width - a4Height) < 2 &&
          Math.abs(bounds.height - a4Width) < 2;

        if (isPortrait || isLandscape) landscape = isLandscape;
        return isPortrait || isLandscape;
      });

      const explicitA4Page =
        hasExplicitPageSize &&
        allExplicitPageSizesAreA4 &&
        hasConsistentOrientation;
      return {
        isA4: hasExplicitPageSize ? explicitA4Page : hasA4Sheet,
        landscape: explicitPageLandscape ?? landscape,
      };
    }, { a4Width: A4_WIDTH_PX, a4Height: A4_HEIGHT_PX });

    let scale = 1;
    if (!printLayout.isA4) {
      const contentSize = await page.evaluate(() => ({
        width: Math.max(
          document.documentElement.scrollWidth,
          document.body.scrollWidth,
          document.documentElement.clientWidth,
        ),
        height: Math.max(
          document.documentElement.scrollHeight,
          document.body.scrollHeight,
        ),
      }));
      scale = Math.min(
        1,
        A4_WIDTH_PX / contentSize.width,
        A4_HEIGHT_PX / contentSize.height,
      );
      if (scale < 0.1) {
        return Response.json(
          { error: "This document is too long to fit on one A4 page." },
          { status: 422 },
        );
      }
    }

    const pdf = await page.pdf({
      format: "A4",
      landscape: printLayout.landscape,
      scale,
      printBackground: true,
      preferCSSPageSize: false,
      displayHeaderFooter: false,
      margin: printLayout.isA4
        ? pageMargins
        : defaultMargins,
    });

    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="document.pdf"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("HTML to PDF conversion failed:", error);
    return Response.json(
      { error: "Could not convert this HTML. Check the document and try again." },
      { status: 500 },
    );
  } finally {
    await browser?.close();
  }
}
