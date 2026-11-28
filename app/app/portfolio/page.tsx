"use client";

import Link from "next/link";
import { useState } from "react";

export default function PortfolioPage() {
  const [published, setPublished] = useState(false);
  return (
    <main className="mx-auto max-w-6xl px-5 py-8 md:px-8">
      <div className="flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[.14em] text-[#8a968e]">Public presence</p><h1 className="mt-1 text-3xl font-black">Portfolio</h1></div><button onClick={() => setPublished((value) => !value)} className="rounded-lg bg-[#215c43] px-4 py-2.5 text-sm font-bold text-white">{published ? "Published" : "Publish portfolio"}</button></div>
      <div className="mt-7 grid overflow-hidden rounded-xl border border-[#dde4dd] bg-white lg:grid-cols-[260px_1fr]">
        <aside className="border-r border-[#e5e9e4] p-5">
          <p className="text-sm font-black">Customize</p>
          {["About", "Experience", "Skills", "Projects", "Contact"].map((item, index) => <div key={item} className="mt-3 flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-[#edf4ef]"><span>{item}</span><span className="text-xs text-[#98a198]">{index < 4 ? "Visible" : "Private"}</span></div>)}
        </aside>
        <div className="bg-[#edf0ec] p-6">
          <div className="mx-auto min-h-[580px] max-w-[760px] rounded-lg bg-[#f9faf7] p-10 shadow-[0_12px_35px_rgba(40,54,44,.10)]">
            <nav className="flex justify-between text-xs font-bold"><span>Alex Morgan</span><span className="text-[#758078]">Work · About · Contact</span></nav>
            <p className="mt-20 max-w-xl text-5xl font-black leading-[1.05]">I design digital products with <span className="text-[#2f7958]">clarity.</span></p>
            <p className="mt-5 max-w-lg text-sm leading-6 text-[#6c796f]">Senior Product Designer focused on research-led systems and measurable customer outcomes.</p>
            <div className="mt-12 grid grid-cols-2 gap-4">
              {[["Northstar redesign", "Activation +28%"], ["Careflow platform", "Time saved 12 hrs/wk"]].map(([title, result]) => <div key={title} className="rounded-lg border border-[#dfe5de] bg-white p-5"><div className="h-28 rounded-md bg-[#dde8df]" /><p className="mt-4 text-sm font-black">{title}</p><p className="mt-1 text-xs text-[#2f7958]">{result}</p></div>)}
            </div>
          </div>
          {published && <p className="mt-4 text-center text-xs font-bold text-[#2f7958]">Public preview: <Link className="underline" href="/p/alex-morgan">/p/alex-morgan</Link></p>}
        </div>
      </div>
    </main>
  );
}
