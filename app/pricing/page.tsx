import Link from "next/link";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { StripeActionButton } from "@/components/stripe-action-button";
import { getCurrentSession } from "@/lib/auth";
import { getUserSubscription, hasProAccess } from "@/lib/billing";

export default function PricingPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto min-h-screen max-w-4xl px-6 py-16">
        <h1 className="text-5xl font-black">Simple pricing</h1>
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          <section className="rounded-xl border border-[#dde4dd] bg-white p-6"><p className="font-black">Free</p><p className="mt-3 text-4xl font-black">$0</p><p className="mt-3 text-sm text-[#69766e]">Profile, 3 resumes, PDF export, and ATS guidance.</p><Suspense fallback={<p className="mt-6 h-11" />}><FreePricingAction /></Suspense></section>
          <section className="rounded-xl border border-[#215c43] bg-[#edf4ef] p-6"><p className="font-black">Pro</p><p className="mt-3 text-4xl font-black">$12<span className="text-sm text-[#69766e]"> / month</span></p><p className="mt-3 text-sm text-[#69766e]">Unlimited drafts, portfolio publishing, and cover letters.</p>
            <Suspense fallback={<p className="mt-6 text-sm text-[#69766e]">Loading plan...</p>}>
              <PricingAction />
            </Suspense>
          </section>
        </div>
      </main>
    </>
  );
}

async function PricingAction() {
  const session = await getCurrentSession();
  const subscription = session ? await getUserSubscription(session.user.id) : null;
  const isPro = hasProAccess(subscription);

  return (
    isPro ? (
      <div className="mt-6 space-y-2">
        <div className="rounded-lg border border-[#215c43] bg-[#215c43] px-4 py-3 text-center text-sm font-bold text-white">
          Active plan
        </div>
        <StripeActionButton action="portal" className="w-full rounded-lg border border-[#215c43] px-4 py-2.5 text-sm font-bold text-[#215c43]">Manage subscription</StripeActionButton>
      </div>
    ) : session ? (
      <StripeActionButton action="checkout" className="mt-6 w-full rounded-lg bg-[#215c43] px-4 py-3 text-sm font-bold text-white">Upgrade to Pro</StripeActionButton>
    ) : (
      <Link href="/sign-in?callbackURL=/app" className="mt-6 block rounded-lg bg-[#215c43] px-4 py-3 text-center text-sm font-bold text-white">Sign in to upgrade</Link>
    )
  );
}

async function FreePricingAction() {
  const session = await getCurrentSession();
  if (!session) {
    return (
      <Link href="/sign-in?callbackURL=/app" className="mt-6 block rounded-lg bg-[#215c43] px-4 py-3 text-center text-sm font-bold text-white">
        Get started
      </Link>
    );
  }

  const subscription = await getUserSubscription(session.user.id);
  if (hasProAccess(subscription)) {
    return (
      <div className="mt-6 rounded-lg border border-[#d7dfd8] bg-[#f7f9f6] px-4 py-3 text-center text-sm font-bold text-[#68746d]">
        Included
      </div>
    );
  }

  return (
    <div className="mt-6 rounded-lg border border-[#215c43] bg-[#edf4ef] px-4 py-3 text-center text-sm font-bold text-[#215c43]">
      Active plan
    </div>
  );
}
