import { SiteHeader } from "@/components/site-header";

export default function FeaturesPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto min-h-screen max-w-5xl px-6 py-16">
        <h1 className="text-5xl font-black">Everything for your next career move.</h1>
        <div className="mt-12 grid gap-5 sm:grid-cols-2">
          {[["Resume builder", "Create and tailor role-specific resumes."], ["ATS guidance", "Compare keywords and improve content."], ["Portfolio", "Publish work from one public profile."], ["Cover letters", "Draft focused letters using supported facts."]].map(([title, text]) => <section key={title} className="rounded-xl border border-[#dde4dd] bg-white p-6"><h2 className="text-xl font-black">{title}</h2><p className="mt-3 text-sm leading-6 text-[#69766e]">{text}</p></section>)}
        </div>
      </main>
    </>
  );
}
