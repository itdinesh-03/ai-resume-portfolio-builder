"use client";

import Link from "next/link";
import { FREE_RESUME_LIMIT } from "@/lib/resume/limits";
import { useStoredResumes, useUserPlan } from "@/lib/resume/store";

export function WorkspaceNewResumeAction() {
  const { resumes, ready } = useStoredResumes();
  const isPro = useUserPlan();
  const atLimit = ready && !isPro && resumes.length >= FREE_RESUME_LIMIT;

  return (
    <Link
      href={atLimit ? "/pricing" : "/app/templates"}
      className="shrink-0 rounded-lg bg-[#215c43] px-2.5 py-2 text-xs font-bold text-white sm:px-4 sm:text-sm"
    >
      <span className="hidden sm:inline">
        {!ready ? "Loading..." : atLimit ? "Upgrade plan" : "New resume"}
      </span>
      <span className="sm:hidden">{atLimit ? "Upgrade" : "New"}</span>
    </Link>
  );
}
