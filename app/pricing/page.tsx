import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default function PricingPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto min-h-screen max-w-4xl px-6 py-16">
        <h1 className="text-5xl font-black">Simple pricing</h1>
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          <section className="rounded-xl border border-[#dde4dd] bg-white p-6"><p className="font-black">Free</p><p className="mt-3 text-4xl font-black">$0</p><p className="mt-3 text-sm text-[#69766e]">Profile, 3 resumes, PDF export, and ATS guidance.</p><Link href="/app" className="mt-6 block rounded-lg bg-[#215c43] px-4 py-3 text-center text-sm font-bold text-white">Get started</Link></section>
          <section className="rounded-xl border border-[#215c43] bg-[#edf4ef] p-6"><p className="font-black">Pro</p><p className="mt-3 text-4xl font-black">$12<span className="text-sm text-[#69766e]"> / month</span></p><p className="mt-3 text-sm text-[#69766e]">Unlimited drafts, portfolio publishing, and cover letters.</p><button className="mt-6 w-full rounded-lg border border-[#215c43] px-4 py-3 text-sm font-bold text-[#215c43]">Coming soon</button></section>
        </div>
      </main>
    </>
  );
}
