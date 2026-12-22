"use client";

import { useEffect, useState } from "react";

type Company = {
  id: number;
  name: string;
  city: string | null;
  website: string | null;
  career_url: string | null;
};

type CompanyData = {
  items: Company[];
  working: boolean;
  failed: boolean;
};

export default function CompanyPanel({
  location,
  searchCount,
}: {
  location: string;
  searchCount: number;
}) {
  const [data, setData] = useState<CompanyData | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;

    async function tick(attempt: number) {
      try {
        const response = await fetch(`/api/companies?location=${encodeURIComponent(location)}`);
        if (!response.ok) throw new Error("Could not load companies.");
        const next = await response.json() as CompanyData;
        if (stopped) return;
        setData(next);
        setError(false);
        if (attempt === 0) {
          void fetch("/api/companies/ensure", { method: "POST" }).catch(() => undefined);
        }
        if (next.working && attempt < 40) {
          timer = setTimeout(() => void tick(attempt + 1), 5000);
        }
      } catch {
        if (!stopped) setError(true);
      }
    }

    void tick(0);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [location, searchCount]);

  return (
    <section aria-live="polite" className="mt-4 rounded-xl border border-[#e1e6e0] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-[#17211b]">
          IT companies in {location || "Gujarat"}
        </h2>
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[10px] text-[#68746d] underline"
        >
          Data © OpenStreetMap contributors
        </a>
      </div>
      {(error || data?.failed) && (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
          Could not update companies. Try again later.
        </p>
      )}
      {(!data || data.working) && !error && (
        <p className="mt-3 text-xs text-[#68746d]">Finding companies…</p>
      )}
      {data && !data.working && data.items.length === 0 && (
        <p className="mt-3 text-xs text-[#68746d]">No companies found for this location.</p>
      )}
      {data && data.items.length > 0 && (
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {data.items.map((company) => (
            <li key={company.id} className="rounded-lg border border-[#edf0ec] px-3 py-2.5 text-xs">
              <strong className="text-[#17211b]">{company.name}</strong>
              {company.city && <span className="text-[#68746d]"> · {company.city}</span>}
              <div className="mt-1 flex flex-wrap gap-3 text-[10px] font-bold text-[#215c43]">
                {company.website ? (
                  <a href={company.website} target="_blank" rel="noopener noreferrer" className="underline">
                    Website
                  </a>
                ) : (
                  <span className="font-normal text-[#68746d]">Website not listed</span>
                )}
                {company.career_url && (
                  <a href={company.career_url} target="_blank" rel="noopener noreferrer" className="underline">
                    Careers
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
