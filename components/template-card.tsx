"use client";

import Link from "next/link";
import { useState } from "react";
import { TEMPLATE_KEY, writeStorage } from "@/lib/resume/store";
import type { TemplateKey } from "@/lib/resume/types";
import { authClient } from "@/lib/auth-client";
import { TemplatePreview } from "./template-preview";

export function TemplateCard({
  templateKey,
  name,
  description,
  bestFor,
  html,
  userId,
  selected = false,
  canCreate = true,
}: {
  templateKey: TemplateKey;
  name: string;
  description: string;
  bestFor: string;
  html: string;
  userId?: string;
  selected?: boolean;
  canCreate?: boolean;
}) {
  const { data: session } = authClient.useSession();
  const [error, setError] = useState("");

  return (
    <article className={`relative rounded-xl border bg-white p-4 transition hover:shadow-lg ${selected ? "border-[#2f7958] ring-2 ring-[#2f7958]/15" : "border-[#dde4dd]"}`}>
      <Link
        href={canCreate ? "/app/templates/new" : "/pricing"}
        onClick={(event) => {
          if (!canCreate) return;
          const saved = writeStorage(TEMPLATE_KEY, templateKey, userId ?? session?.user.id ?? "anonymous");
          if (!saved) {
            event.preventDefault();
            setError("Could not select this template. Check browser storage and try again.");
          }
        }}
        className="block rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c43]"
      >
        <div className="mx-auto w-fit overflow-hidden rounded-md border border-[#edf0ec]">
          <TemplatePreview html={html} width={260} title={`${name} template preview`} />
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <p className="font-black">{name}</p>
          {selected && <span className="rounded-full bg-[#edf4ef] px-2 py-1 text-[10px] font-bold text-[#215c43]">Selected</span>}
        </div>
        <p className="mt-1 text-xs leading-5 text-[#68746d]">{description}</p>
        <p className="mt-4 border-t border-[#edf0ec] pt-3 text-xs font-bold text-[#215c43]">
          {canCreate ? "Use this template →" : "Upgrade to Pro to create more →"}
        </p>
      </Link>
      <p className="mt-2 text-[11px] font-bold uppercase tracking-[.1em] text-[#2f7958]">{bestFor}</p>
      {error && <p role="alert" className="mt-2 text-xs font-semibold text-red-700">{error}</p>}
    </article>
  );
}
