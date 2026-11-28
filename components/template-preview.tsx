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
  title = "Resume preview",
}: {
  html: string;
  width: number;
  pages?: number;
  interactive?: boolean;
  title?: string;
}) {
  const scale = width / PAGE_W;
  return (
    <div
      className="relative overflow-hidden bg-white"
      style={{ width, height: PAGE_H * pages * scale }}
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
