"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { AccountPlanAvatar } from "@/components/account-plan-avatar";
import { BrandLogo } from "@/components/brand-logo";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  WorkspaceCurrentPage,
  WorkspaceMobileNavigation,
  WorkspaceSidebarNav,
} from "@/components/workspace-navigation";
import { WorkspaceNewResumeAction } from "@/components/workspace-new-resume-action";

type WorkspaceAppShellProps = {
  children: ReactNode;
  userName: string;
  userEmail: string;
  initials: string;
  isPro: boolean;
};

export function WorkspaceAppShell({
  children,
  userName,
  userEmail,
  initials,
  isPro,
}: WorkspaceAppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="workspace-theme min-h-screen bg-[#f5f7f4] text-[#1a261f]">
      <aside
        id="workspace-desktop-sidebar"
        aria-label="Workspace navigation"
        className={`fixed inset-y-0 left-0 z-20 hidden w-[224px] border-r border-[#e3e8e2] bg-white px-4 py-5 ${sidebarOpen ? "md:block" : ""}`}
      >
        <div className="[&>a]:px-2 [&>a]:text-base [&_svg]:size-8">
          <BrandLogo />
        </div>
        <WorkspaceSidebarNav />
        <div className="absolute bottom-5 left-4 right-4">
          <div className="rounded-xl border border-[#dfe6df] bg-[#fafbf9] p-3">
            <p className="text-xs font-bold">{isPro ? "Pro plan" : "Free plan"}</p>
            <Link href="/pricing" className="mt-2 block text-[11px] font-semibold text-[#2f7958]">
              {isPro ? "Manage subscription" : "Explore Pro"}
            </Link>
          </div>
        </div>
      </aside>
      <div className={sidebarOpen ? "md:pl-[224px]" : ""}>
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-2 border-b border-[#e4e8e3] bg-white/95 px-3 backdrop-blur sm:px-5 md:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <WorkspaceMobileNavigation userName={userName} userEmail={userEmail} />
            <button
              type="button"
              onClick={() => setSidebarOpen((open) => !open)}
              aria-label={sidebarOpen ? "Close workspace sidebar" : "Open workspace sidebar"}
              aria-expanded={sidebarOpen}
              aria-controls="workspace-desktop-sidebar"
              title={sidebarOpen ? "Close sidebar" : "Open sidebar"}
              className="hidden size-9 shrink-0 place-items-center rounded-lg border border-[#dce3dc] text-[#215c43] md:grid"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-5">
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M9 4v16" />
                {sidebarOpen
                  ? <path strokeLinecap="round" strokeLinejoin="round" d="m16 9-3 3 3 3" />
                  : <path strokeLinecap="round" strokeLinejoin="round" d="m13 9 3 3-3 3" />}
              </svg>
            </button>
            <WorkspaceCurrentPage />
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <WorkspaceNewResumeAction />
            <ThemeToggle />
            <div className="hidden text-right sm:block">
              <p className="max-w-48 truncate text-xs font-bold">{userName}</p>
              <p className="max-w-48 truncate text-[11px] text-[#879087]">{userEmail}</p>
            </div>
            <div className="hidden sm:block">
              <AccountPlanAvatar initials={initials} isPro={isPro} name={userName} />
            </div>
            <div className="hidden sm:block"><SignOutButton /></div>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
