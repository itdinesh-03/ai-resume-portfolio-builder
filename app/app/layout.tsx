import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { UserStorageProvider } from "@/components/user-storage-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  WorkspaceCurrentPage,
  WorkspaceMobileNavigation,
  WorkspaceSidebarNav,
} from "@/components/workspace-navigation";
import { getCurrentSession } from "@/lib/auth";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-[#68746d]">Checking your sign-in...</div>}>
      <AuthenticatedAppLayout>{children}</AuthenticatedAppLayout>
    </Suspense>
  );
}

async function AuthenticatedAppLayout({ children }: { children: React.ReactNode }) {
  const session = await getCurrentSession();
  if (!session) redirect("/sign-in?callbackURL=/app");
  const initials = session.user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <UserStorageProvider identity={{ userId: session.user.id, name: session.user.name, email: session.user.email }}>
    <div className="workspace-theme min-h-screen bg-[#f5f7f4] text-[#1a261f]">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[224px] border-r border-[#e3e8e2] bg-white px-4 py-5 md:block">
        <Link href="/" className="flex items-center gap-2 px-2 text-base font-black">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#215c43] text-sm text-white">C</span>
          CareerCraft
        </Link>
        <WorkspaceSidebarNav />
        <div className="absolute bottom-5 left-4 right-4">
          <div className="rounded-xl border border-[#dfe6df] bg-[#fafbf9] p-3">
            <p className="text-xs font-bold">Free plan</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#e4e9e4]"><div className="h-full w-3/5 rounded-full bg-[#2f7958]" /></div>
            <p className="mt-2 text-[11px] text-[#879187]">3 of 5 exports used</p>
          </div>
        </div>
      </aside>
      <div className="md:pl-[224px]">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-2 border-b border-[#e4e8e3] bg-white/95 px-3 backdrop-blur sm:px-5 md:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <WorkspaceMobileNavigation userName={session.user.name} userEmail={session.user.email} />
            <WorkspaceCurrentPage />
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <Link href="/app/templates" className="shrink-0 rounded-lg bg-[#215c43] px-2.5 py-2 text-xs font-bold text-white sm:px-4 sm:text-sm">
              <span className="hidden sm:inline">New resume</span>
              <span className="sm:hidden">New</span>
            </Link>
            <ThemeToggle />
            <div className="hidden text-right sm:block">
              <p className="max-w-48 truncate text-xs font-bold">{session.user.name}</p>
              <p className="max-w-48 truncate text-[11px] text-[#879087]">{session.user.email}</p>
            </div>
            <div aria-label={`${session.user.name} account`} className="hidden size-9 place-items-center rounded-full bg-[#dde8df] text-xs font-black sm:grid">{initials || "U"}</div>
            <div className="hidden sm:block"><SignOutButton /></div>
          </div>
        </header>
        {children}
      </div>
    </div>
    </UserStorageProvider>
  );
}
