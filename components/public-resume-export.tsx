"use client";

import { useState } from "react";
import { fileSlug } from "@/lib/resume/profile";
import { fitResumeHtmlForPdf } from "@/lib/resume/pdf-export";
import { getResumePdfMargin } from "@/lib/resume/templates";
import type { TemplateKey } from "@/lib/resume/types";

export function PublicResumeExport({
  html,
  name,
  template,
}: {
  html: string;
  name: string;
  template: TemplateKey;
}) {
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  const exportPdf = async () => {
    setExporting(true);
    setError("");
    try {
      const pdfHtml = await fitResumeHtmlForPdf(html);
      const response = await fetch("/api/html-to-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          html: pdfHtml,
          margin: getResumePdfMargin(template),
        }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Could not export PDF.");
      }

      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `${fileSlug(name)}-resume.pdf`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : "Could not export PDF.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="fixed right-5 top-5 z-20 flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={exportPdf}
        disabled={exporting}
        className="rounded-lg border border-[#d9e1da] bg-white px-4 py-2.5 text-sm font-bold text-[#215c43] shadow-[0_8px_24px_rgba(40,54,44,.14)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {exporting ? "Exporting..." : "Export PDF"}
      </button>
      {error && (
        <p role="alert" className="max-w-[280px] rounded-md bg-white px-3 py-2 text-xs text-red-700 shadow">
          {error}
        </p>
      )}
    </div>
  );
}
