type PageProps = { params: Promise<{ username: string }> };

export const instant = false;

export default async function PublicPortfolioPage({ params }: PageProps) {
  const { username } = await params;
  const name = username.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
  return (
    <main className="min-h-screen bg-[#f9faf7] text-[#17211b]">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-6 py-6 text-sm font-bold"><span>{name}</span><span className="text-[#7b877f]">Work · About · Contact</span></nav>
      <section className="mx-auto max-w-5xl px-6 pb-20 pt-16">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-[#2f7958]">Product Designer</p>
        <h1 className="mt-5 max-w-3xl text-6xl font-black leading-[1.02]">I design digital products with clarity.</h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-[#68756d]">Turning complex workflows into accessible, measurable customer experiences.</p>
        <h2 className="mt-20 text-sm font-black uppercase tracking-[.14em]">Selected work</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {[["Northstar redesign", "B2B SaaS · Product strategy"], ["Careflow platform", "Healthcare · Design systems"]].map(([title, meta]) => <article key={title} className="rounded-xl border border-[#dde4dd] bg-white p-5"><div className="h-48 rounded-lg bg-[#dde8df]" /><p className="mt-5 font-black">{title}</p><p className="mt-1 text-xs text-[#859087]">{meta}</p></article>)}
        </div>
      </section>
    </main>
  );
}
