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
import { BrandLogo } from "@/components/brand-logo";
import { WorkspaceNewResumeAction } from "@/components/workspace-new-resume-action";
import { AccountPlanAvatar } from "@/components/account-plan-avatar";
import { getUserSubscription, hasProAccess } from "@/lib/billing";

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
  const subscription = await getUserSubscription(session.user.id);
  const isPro = hasProAccess(subscription);
  const initials = session.user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <UserStorageProvider identity={{ userId: session.user.id, name: session.user.name, email: session.user.email, isPro }}>
    <div className="workspace-theme min-h-screen bg-[#f5f7f4] text-[#1a261f]">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[224px] border-r border-[#e3e8e2] bg-white px-4 py-5 md:block">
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
      <div className="md:pl-[224px]">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-2 border-b border-[#e4e8e3] bg-white/95 px-3 backdrop-blur sm:px-5 md:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <WorkspaceMobileNavigation userName={session.user.name} userEmail={session.user.email} />
            <WorkspaceCurrentPage />
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <WorkspaceNewResumeAction />
            <ThemeToggle />
            <div className="hidden text-right sm:block">
              <p className="max-w-48 truncate text-xs font-bold">{session.user.name}</p>
              <p className="max-w-48 truncate text-[11px] text-[#879087]">{session.user.email}</p>
            </div>
            <div className="hidden sm:block">
              <AccountPlanAvatar initials={initials} isPro={isPro} name={session.user.name} />
            </div>
            <div className="hidden sm:block"><SignOutButton /></div>
          </div>
        </header>
        {children}
      </div>
    </div>
    </UserStorageProvider>
  );
}
