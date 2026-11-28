"use client";

import { useEffect, useRef, useState } from "react";

const PAGE_W = 794; // A4 at 96 dpi
const PAGE_H = 1123;

/**
 * Displays resume HTML in a sandboxed iframe (no scripts, no same-origin
 * access) scaled to `width`. `pages` sets how many A4 pages tall the viewport is.
 */
export function TemplatePreview({
  html,
  width,
  pages = 1,
  interactive = false,
  fitToContainer = false,
  title = "Resume preview",
}: {
  html: string;
  width: number;
  pages?: number;
  interactive?: boolean;
  fitToContainer?: boolean;
  title?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [renderedWidth, setRenderedWidth] = useState(width);

  useEffect(() => {
    if (!fitToContainer || !containerRef.current) return;
    const observer = new ResizeObserver(([entry]) => {
      setRenderedWidth(Math.max(1, Math.min(width, entry.contentRect.width)));
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [fitToContainer, width]);

  const scale = renderedWidth / PAGE_W;
  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden bg-white"
      style={{
        width: fitToContainer ? "100%" : width,
        maxWidth: fitToContainer ? width : undefined,
        height: PAGE_H * pages * scale,
      }}
    >
      <iframe
        title={title}
        sandbox=""
        srcDoc={html}
        tabIndex={interactive ? 0 : -1}
        style={{
          width: PAGE_W,
          height: PAGE_H * pages,
          border: 0,
          transformOrigin: "top left",
          transform: `scale(${scale})`,
          pointerEvents: interactive ? "auto" : "none",
        }}
      />
    </div>
  );
}
