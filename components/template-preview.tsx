"use client";

import { useEffect, useRef, useState } from "react";

const PAGE_W = 794; // A4 at 96 dpi
const PAGE_H = 1123;

/**
 * Displays script-disabled resume HTML in a sandboxed iframe scaled to `width`.
 * `autoPages` sizes the frame to its full content, with at least one A4 page.
 */
export function TemplatePreview({
  html,
  width,
  pages = 1,
  autoPages = false,
  interactive = false,
  fitToContainer = false,
  title = "Resume preview",
}: {
  html: string;
  width: number;
  pages?: number;
  autoPages?: boolean;
  interactive?: boolean;
  fitToContainer?: boolean;
  title?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [renderedWidth, setRenderedWidth] = useState(width);
  const [measuredHeight, setMeasuredHeight] = useState<number | null>(null);

  useEffect(() => {
    if (!fitToContainer || !containerRef.current) return;
    const observer = new ResizeObserver(([entry]) => {
      setRenderedWidth(Math.max(1, Math.min(width, entry.contentRect.width)));
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [fitToContainer, width]);

  useEffect(() => {
    if (!autoPages || !iframeRef.current) return;
    const iframe = iframeRef.current;
    let resizeObserver: ResizeObserver | undefined;
    let animationFrame = 0;

    const measureContent = () => {
      const document = iframe.contentDocument;
      const documentElement = document?.documentElement;
      if (!documentElement) return;
      const contentHeight = Math.max(
        documentElement.scrollHeight,
        documentElement.offsetHeight,
        document.body?.scrollHeight ?? 0,
        document.body?.offsetHeight ?? 0,
      );
      setMeasuredHeight(Math.max(PAGE_H, Math.ceil(contentHeight)));

      if (!resizeObserver && document.body) {
        resizeObserver = new ResizeObserver(measureContent);
        resizeObserver.observe(documentElement);
        resizeObserver.observe(document.body);
      }
    };

    const handleLoad = () => {
      resizeObserver?.disconnect();
      resizeObserver = undefined;
      animationFrame = requestAnimationFrame(measureContent);
    };

    iframe.addEventListener("load", handleLoad);
    animationFrame = requestAnimationFrame(measureContent);

    return () => {
      iframe.removeEventListener("load", handleLoad);
      cancelAnimationFrame(animationFrame);
      resizeObserver?.disconnect();
    };
  }, [autoPages, html]);

  const frameHeight = autoPages ? measuredHeight ?? PAGE_H : PAGE_H * pages;
  const scale = renderedWidth / PAGE_W;
  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden bg-white"
      style={{
        width: fitToContainer ? "100%" : width,
        maxWidth: fitToContainer ? width : undefined,
        height: frameHeight * scale,
      }}
    >
      <iframe
        ref={iframeRef}
        title={title}
        sandbox={interactive ? "allow-same-origin allow-popups allow-popups-to-escape-sandbox" : "allow-same-origin"}
        srcDoc={html}
        tabIndex={interactive ? 0 : -1}
        style={{
          width: PAGE_W,
          height: frameHeight,
          overflow: "hidden",
          border: 0,
          transformOrigin: "top left",
          transform: `scale(${scale})`,
          pointerEvents: interactive ? "auto" : "none",
        }}
      />
    </div>
  );
}
