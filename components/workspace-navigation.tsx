"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { SignOutButton } from "@/components/sign-out-button";
import { BrandLogo } from "@/components/brand-logo";

const navItems = [
  { label: "Overview", href: "/app", icon: "/overview.svg" },
  { label: "My profile", href: "/app/profile", icon: "/my-profile.svg" },
  { label: "Templates", href: "/app/templates", icon: "/templates.svg" },
  { label: "Resumes", href: "/app/resumes", icon: "/resumes.svg" },
  { label: "ATS checker", href: "/app/templates/ats", icon: "/ats-checker-logo.svg" },
  { label: "Adzuna Jobs", href: "/app/adzuna-jobs", icon: "/job-finder.svg" },
  { label: "Find Jobs", href: "/app/jobs", icon: "/job-finder.svg" },
  { label: "Portfolio", href: "/app/portfolio", icon: "/portfolio.svg" },
];

function NavIcon({ icon }: { icon: string }) {
  return icon.startsWith("/")
    ? (
      <Image
        src={icon}
        alt=""
        width={24}
        height={24}
        className={`workspace-nav-icon size-5 ${icon === "/ats-checker-logo.svg" ? "workspace-nav-icon-ats" : ""}`}
        aria-hidden="true"
      />
    )
    : <>{icon}</>;
}

function getActiveItem(pathname: string) {
  return [...navItems]
    .sort((a, b) => b.href.length - a.href.length)
    .find(({ href }) =>
      href === "/app"
        ? pathname === href
        : pathname === href || pathname.startsWith(`${href}/`),
    );
}

export function WorkspaceSidebarNav() {
  const pathname = usePathname();
  const activeItem = getActiveItem(pathname);

  return (
    <nav className="mt-8 space-y-1">
      {navItems.map(({ label, href, icon }) => {
        const isActive = activeItem?.href === href;
        const current = isActive ? pathname === href ? "page" : "location" : undefined;

        return (
          <Link
            key={href}
            href={href}
            aria-current={current}
            className={`workspace-nav-link flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
              isActive
                ? "bg-[#edf4ef] text-[#215c43]"
                : "text-[#66736b] hover:bg-[#edf4ef] hover:text-[#215c43]"
            }`}
          >
            <span className="grid w-5 place-items-center text-center text-base"><NavIcon icon={icon} /></span>{label}
          </Link>
        );
      })}
    </nav>
  );
}

export function WorkspaceMobileNavigation({
  userName,
  userEmail,
}: {
  userName: string;
  userEmail: string;
}) {
  const pathname = usePathname();
  const activeItem = getActiveItem(pathname);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label={open ? "Close workspace navigation" : "Open workspace navigation"}
        aria-expanded={open}
        aria-controls="workspace-mobile-navigation"
        onClick={() => setOpen((current) => !current)}
        className="grid size-9 shrink-0 place-items-center rounded-lg border border-[#dce3dc] text-[#215c43]"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-5">
          {open
            ? <path strokeLinecap="round" d="m6 6 12 12M18 6 6 18" />
            : <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />}
        </svg>
      </button>
      {open && typeof document !== "undefined" && createPortal(
        <>
          <button
            type="button"
            aria-label="Close workspace navigation"
            onClick={() => setOpen(false)}
            className="fixed inset-x-0 bottom-0 top-16 z-40 bg-black/30"
          />
          <aside
            id="workspace-mobile-navigation"
            aria-label="Workspace navigation"
            className="workspace-theme-portal fixed bottom-0 left-0 top-16 z-50 flex w-72 max-w-[calc(100vw-1rem)] flex-col overflow-y-auto border-r border-[#e3e8e2] bg-white px-4 py-5 shadow-xl"
          >
            <div className="flex items-center justify-between gap-3 px-2">
              <div onClick={() => setOpen(false)} className="[&_a]:text-base [&_svg]:size-8">
                <BrandLogo />
              </div>
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-2 py-1 text-xs font-bold text-[#68746d]">
                Close
              </button>
            </div>
            <nav aria-label="Workspace" className="mt-7 space-y-1">
              {navItems.map(({ label, href, icon }) => {
                const isActive = activeItem?.href === href;
                const current = isActive ? pathname === href ? "page" : "location" : undefined;
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setOpen(false)}
                    aria-current={current}
                    className={`workspace-nav-link flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold ${
                      isActive ? "bg-[#edf4ef] text-[#215c43]" : "text-[#66736b] hover:bg-[#edf4ef] hover:text-[#215c43]"
                    }`}
                  >
                    <span className="grid w-5 place-items-center text-center text-base"><NavIcon icon={icon} /></span>
                    {label}
                  </Link>
                );
              })}
            </nav>
            <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#e5e9e4] px-2 pt-4">
              <div className="min-w-0">
                <p className="truncate text-xs font-bold">{userName}</p>
                <p className="truncate text-[11px] text-[#879087]">{userEmail}</p>
              </div>
              <SignOutButton />
            </div>
          </aside>
        </>,
        document.body,
      )}
    </div>
  );
}

export function WorkspaceCurrentPage() {
  const pathname = usePathname();
  const activeItem = getActiveItem(pathname);

  return (
    <p className="truncate text-xs font-semibold text-[#7b877e] sm:text-sm">
      {activeItem?.label ?? "Workspace"}
    </p>
  );
}
