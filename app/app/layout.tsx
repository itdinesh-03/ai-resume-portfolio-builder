import { Suspense } from "react";
import { redirect } from "next/navigation";
import { UserStorageProvider } from "@/components/user-storage-provider";
import { WorkspaceAppShell } from "@/components/workspace-app-shell";
import { getCurrentSession } from "@/lib/auth";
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
      <WorkspaceAppShell
        userName={session.user.name}
        userEmail={session.user.email}
        initials={initials}
        isPro={isPro}
      >
        {children}
      </WorkspaceAppShell>
    </UserStorageProvider>
  );
}
