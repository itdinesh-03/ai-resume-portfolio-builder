import Link from "next/link";
import { Suspense } from "react";
import { getCurrentSession } from "@/lib/auth";

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-5">
      <Link href="/" className="flex items-center gap-2 text-lg font-bold">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-[#215c43] text-white">C</span>
        CareerCraft
      </Link>
      <nav className="hidden items-center gap-8 text-sm font-semibold md:flex">
        <Link href="/features">Features</Link>
        <Link href="/templates">Templates</Link>
        <Link href="/pricing">Pricing</Link>
      </nav>
      <Suspense fallback={<div aria-hidden="true" className="h-10 w-32" />}>
        <AccountActions />
      </Suspense>
    </header>
  );
}

async function AccountActions() {
  const session = await getCurrentSession();

  if (!session) {
    return (
      <div className="flex items-center gap-3">
        <Link href="/sign-in" className="px-3 py-2 text-sm font-semibold">Sign in</Link>
        <Link href="/sign-up" className="rounded-lg bg-[#215c43] px-4 py-2.5 text-sm font-bold text-white shadow-sm">
          Sign up
        </Link>
      </div>
    );
  }

  const name = session.user.name.trim();
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "U";

  return (
    <div className="flex items-center gap-3">
      <Link
        href="/app/profile"
        aria-label={`Open ${name || "your"} profile`}
        title={name || "Profile"}
        className="flex max-w-52 shrink-0 items-center gap-2"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#dde8df] text-xs font-black text-[#215c43]">
          {initials}
        </span>
      </Link>
      <Link href="/app" className="rounded-lg bg-[#215c43] px-4 py-2.5 text-sm font-bold text-white shadow-sm">
        Build my resume
      </Link>
    </div>
  );
}
