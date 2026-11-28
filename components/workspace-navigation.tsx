"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { label: "Overview", href: "/app", icon: "⌂" },
  { label: "My profile", href: "/app/profile", icon: "◎" },
  { label: "Templates", href: "/app/templates", icon: "▤" },
  { label: "Resumes", href: "/app/resumes", icon: "▤" },
  { label: "ATS checker", href: "/app/templates/ats", icon: "✓" },
  { label: "Portfolio", href: "/app/portfolio", icon: "◫" },
];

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
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
              isActive
                ? "bg-[#edf4ef] text-[#215c43]"
                : "text-[#66736b] hover:bg-[#edf4ef] hover:text-[#215c43]"
            }`}
          >
            <span className="w-5 text-center text-base">{icon}</span>{label}
          </Link>
        );
      })}
    </nav>
  );
}

export function WorkspaceCurrentPage() {
  const pathname = usePathname();
  const activeItem = getActiveItem(pathname);

  return (
    <p className="text-sm font-semibold text-[#7b877e]">
      {activeItem?.label ?? "Workspace"}
    </p>
  );
}
