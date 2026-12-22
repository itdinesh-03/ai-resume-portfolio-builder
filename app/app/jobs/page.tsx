type IconName =
  | "briefcase"
  | "location"
  | "chevron"
  | "calendar"
  | "building"
  | "clock"
  | "search"
  | "filter"
  | "remote"
  | "bookmark";

function Icon({
  name,
  className = "size-4",
}: {
  name: IconName;
  className?: string;
}) {
  const shared = {
    "aria-hidden": true as const,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
  };

  switch (name) {
    case "briefcase":
      return (
        <svg {...shared}>
          <rect x="3" y="7" width="18" height="14" rx="2" />
          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" />
        </svg>
      );
    case "location":
      return (
        <svg {...shared}>
          <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
      );
    case "chevron":
      return (
        <svg {...shared}>
          <path d="m7 10 5 5 5-5" />
        </svg>
      );
    case "calendar":
      return (
        <svg {...shared}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        </svg>
      );
    case "building":
      return (
        <svg {...shared}>
          <path d="M4 21V5l8-3v19M12 9h8v12M2 21h20M7 8h2M7 12h2M7 16h2M15 13h2M15 17h2" />
        </svg>
      );
    case "clock":
      return (
        <svg {...shared}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case "search":
      return (
        <svg {...shared}>
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 5 5" />
        </svg>
      );
    case "filter":
      return (
        <svg {...shared}>
          <path d="M4 5h16l-6.5 7.5V19l-3 1v-7.5L4 5Z" />
        </svg>
      );
    case "remote":
      return (
        <svg {...shared}>
          <rect x="3" y="4" width="18" height="13" rx="2" />
          <path d="M8 21h8M12 17v4" />
        </svg>
      );
    case "bookmark":
      return (
        <svg {...shared}>
          <path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4V4.5Z" />
        </svg>
      );
  }
}

const jobs = [
  {
    company: "TechNova Technologies",
    mark: "TN",
    markStyle: "text-[#215c43]",
    title: "Senior Full-Stack Developer",
    location: "Ahmedabad, Gujarat",
    experience: "5+ years",
    salary: "₹18L – ₹30L per annum",
    posted: "Posted 1 day ago",
    skills: ["Node.js", "React", "TypeScript", "AWS", "Next.js"],
  },
  {
    company: "CloudBridge Solutions",
    mark: "cloud",
    markStyle: "text-[#2f7958]",
    title: "Node.js Developer",
    location: "Ahmedabad, Gujarat",
    experience: "3–6 years",
    salary: "₹12L – ₹20L per annum",
    posted: "Posted 2 days ago",
    skills: ["Node.js", "Express.js", "React", "MongoDB", "AWS"],
  },
  {
    company: "DevOrbit Systems",
    mark: "orbit",
    markStyle: "text-[#215c43]",
    title: "React & Python Engineer",
    location: "Ahmedabad, Gujarat",
    experience: "3–7 years",
    salary: "₹15L – ₹25L per annum",
    posted: "Posted 3 days ago",
    skills: ["React", "Python", "Django", "FastAPI", "PostgreSQL"],
  },
];

const selectClass =
  "h-9 w-full appearance-none rounded-lg border border-[#dfe5df] bg-white px-3 pr-9 text-xs font-medium text-[#17211b] outline-none focus:border-[#2f7958] focus:ring-2 focus:ring-[#2f7958]/15";

function SelectField({
  label,
  icon,
  value,
  options,
}: {
  label: string;
  icon: IconName;
  value: string;
  options: string[];
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-[10px] font-bold text-[#425148]">
        {label}
      </span>
      <span className="relative flex items-center">
        <Icon
          name={icon}
          className="pointer-events-none absolute left-2.5 size-4 text-[#2f7958]"
        />
        <select
          className={`${selectClass} pl-8`}
          defaultValue={value}
          aria-label={label}
        >
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
        <Icon
          name="chevron"
          className="pointer-events-none absolute right-2.5 size-4 text-[#526258]"
        />
      </span>
    </label>
  );
}

function FilterChoice({
  label,
  type = "checkbox",
  checked = false,
}: {
  label: string;
  type?: "checkbox" | "radio";
  checked?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-1.5 text-[10px] leading-4 text-[#68746d]">
      <input
        type={type}
        name={type === "radio" ? "posted" : undefined}
        defaultChecked={checked}
        className="size-3 accent-[#2f7958]"
      />
      {label}
    </label>
  );
}

function CompanyMark({ mark, className }: { mark: string; className: string }) {
  if (mark === "cloud") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 48 40"
        className={`h-9 w-11 ${className}`}
        fill="currentColor"
      >
        <path d="M13 33h22a9 9 0 0 0 1-18 13 13 0 0 0-24-2A10 10 0 0 0 13 33Z" />
        <path d="m22 17-5 9h6l-2 7 10-12h-7l3-4Z" fill="white" />
      </svg>
    );
  }
  if (mark === "orbit") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 52 36"
        className={`h-9 w-12 ${className}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
      >
        <path d="M26 18C14 1 3 7 3 18s11 17 23 0 23-17 23 0-11 17-23 0Z" />
      </svg>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`text-[29px] font-black leading-none tracking-[-.12em] ${className}`}
    >
      {mark}
    </span>
  );
}

export default function JobsPage() {
  return (
    <main className="mx-auto max-w-[1240px] px-3 py-5 sm:px-5 lg:px-7">
      <section className="relative overflow-hidden rounded-2xl bg-[#f7faf8] px-4 py-5 sm:px-7">
        <div className="flex items-center gap-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-full bg-[#dbe9df] text-[#215c43] sm:size-16">
            <Icon name="briefcase" className="size-8" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold leading-tight tracking-tight text-[#17211b] sm:text-3xl">
              Find Jobs that match your skills
            </h1>
            <p className="mt-1 text-xs text-[#526258] sm:text-base">
              Discover opportunities directly from company career pages.
            </p>
          </div>
          <div
            className="ml-auto hidden shrink-0 pr-2 sm:block"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 168 88"
              className="h-[78px] w-40 text-[#215c43]"
              fill="none"
            >
              <path d="M12 83h145" stroke="#9db5a3" strokeWidth="2" />
              <path
                d="m20 83 10-32a14 14 0 0 1 25 0l11 32M107 83l9-44a17 17 0 0 1 32 1l10 43"
                fill="#dbe9df"
              />
              <rect
                x="51"
                y="5"
                width="94"
                height="69"
                rx="5"
                fill="white"
                stroke="currentColor"
                strokeWidth="5"
                transform="rotate(2 51 5)"
              />
              <rect
                x="63"
                y="16"
                width="39"
                height="15"
                rx="4"
                fill="#2f7958"
              />
              <path
                d="M70 24h25M66 39h55M66 48h46M66 57h43"
                stroke="#dfe8e0"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <circle
                cx="132"
                cy="50"
                r="14"
                fill="white"
                stroke="#2f7958"
                strokeWidth="4"
              />
              <path
                d="m142 61 9 10"
                stroke="#2f7958"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>

        <div className="mt-4 grid gap-x-4 gap-y-3 rounded-xl border border-[#e1e6e0] bg-white/85 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <SelectField
              label="Location"
              icon="location"
              value="Ahmedabad, Gujarat"
              options={["Ahmedabad, Gujarat", "Remote", "Any location"]}
            />
          </div>
          <div className="lg:col-span-4">
            <SelectField
              label="Job Role"
              icon="briefcase"
              value="Full-Stack Developer"
              options={[
                "Full-Stack Developer",
                "Frontend Developer",
                "Backend Developer",
              ]}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-5">
            <span className="mb-1 block text-[10px] font-bold text-[#425148]">
              Technologies
            </span>
            <div className="flex h-9 items-center gap-1 overflow-hidden rounded-lg border border-[#dfe5df] bg-white px-2">
              {["Node.js", "React", "Python"].map((technology) => (
                <span
                  key={technology}
                  className="rounded-full bg-[#edf4ef] px-2 py-1 text-[10px] font-medium text-[#215c43]"
                >
                  {technology} <span aria-hidden="true">×</span>
                </span>
              ))}
              <Icon
                name="chevron"
                className="ml-auto size-4 shrink-0 text-[#526258]"
              />
            </div>
          </div>
          <div className="sm:col-span-1 lg:col-span-3">
            <SelectField
              label="Experience"
              icon="calendar"
              value="5+ years"
              options={["5+ years", "1–3 years", "3–5 years", "Fresher"]}
            />
          </div>
          <div className="sm:col-span-1 lg:col-span-3">
            <SelectField
              label="Employment Type"
              icon="briefcase"
              value="Full-time"
              options={["Full-time", "Part-time", "Contract"]}
            />
          </div>
          <label className="flex min-h-9 items-center gap-2 text-xs font-medium text-[#425148] lg:col-span-2">
            <Icon name="remote" className="size-4" />
            <span>Remote Jobs</span>
            <input type="checkbox" className="peer sr-only" />
            <span
              aria-hidden="true"
              className="relative ml-auto h-5 w-10 rounded-full bg-[#dfe5df] transition peer-checked:bg-[#2f7958] after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5"
            />
          </label>
          <button
            type="button"
            className="flex h-9 items-center justify-center gap-2 rounded-lg bg-[#215c43] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#184a35] lg:col-span-4"
          >
            <Icon name="search" className="size-4" />
            Search Jobs
          </button>
        </div>
      </section>

      <section
        aria-label="Job search results"
        className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-[#e1e6e0] bg-[#f7f9f6] px-3 py-2.5 text-[11px] text-[#425148] sm:px-4"
      >
        <span className="flex items-center gap-1.5">
          <Icon name="briefcase" className="size-4 text-[#2f7958]" />
          <strong className="text-[#2f7958]">128</strong> jobs found
        </span>
        <span className="hidden h-4 border-l border-[#cbd9ce] sm:block" />
        <span className="flex items-center gap-1.5">
          <Icon name="building" className="size-4" />
          <strong>42</strong> companies
        </span>
        <span className="hidden h-4 border-l border-[#cbd9ce] sm:block" />
        <span className="flex items-center gap-1.5">
          <Icon name="clock" className="size-4" />
          Updated today
        </span>
        <label className="ml-auto flex items-center gap-1.5 font-medium">
          Sort by:
          <select
            className="rounded-md border border-[#dce3dc] bg-white px-2 py-1 text-[10px] font-semibold text-[#425148]"
            defaultValue="Newest First"
            aria-label="Sort results"
          >
            <option>Newest First</option>
            <option>Most Relevant</option>
            <option>Salary: High to Low</option>
          </select>
        </label>
      </section>

      <div className="mt-3 grid items-start gap-3 lg:grid-cols-[205px_minmax(0,1fr)]">
        <aside className="rounded-xl border border-[#e1e6e0] bg-white p-3">
          <h2 className="flex items-center gap-2 border-b border-[#edf0ec] pb-2 text-xs font-bold text-[#17211b]">
            <Icon name="filter" className="size-4" /> Filter Results
          </h2>
          <fieldset className="mt-2 border-b border-[#edf0ec] pb-2">
            <legend className="mb-1 text-[10px] font-bold text-[#425148]">
              Date Posted
            </legend>
            <div className="space-y-0.5">
              <FilterChoice label="Any Time" type="radio" checked />
              <FilterChoice label="Last 3 Days" type="radio" />
              <FilterChoice label="Last 7 Days" type="radio" />
              <FilterChoice label="Last 30 Days" type="radio" />
            </div>
          </fieldset>
          <fieldset className="border-b border-[#edf0ec] py-2">
            <legend className="mb-1 text-[10px] font-bold text-[#425148]">
              Work Mode
            </legend>
            <div className="space-y-0.5">
              <FilterChoice label="Remote" />
              <FilterChoice label="On-site" />
              <FilterChoice label="Hybrid" />
            </div>
          </fieldset>
          <fieldset className="border-b border-[#edf0ec] py-2">
            <legend className="mb-1 text-[10px] font-bold text-[#425148]">
              Experience Level
            </legend>
            <div className="space-y-0.5">
              <FilterChoice label="Fresher" />
              <FilterChoice label="1–3 Years" />
              <FilterChoice label="3–5 Years" />
              <FilterChoice label="5+ Years" />
            </div>
          </fieldset>
          <fieldset className="pt-2">
            <legend className="mb-1 text-[10px] font-bold text-[#425148]">
              Technologies
            </legend>
            <div className="space-y-0.5">
              <FilterChoice label="Node.js" />
              <FilterChoice label="React" />
              <FilterChoice label="Python" />
            </div>
            <button
              type="button"
              className="mt-1 text-[10px] font-semibold text-[#2f7958]"
            >
              Show more⌄
            </button>
          </fieldset>
        </aside>

        <section aria-label="Matching jobs" className="space-y-2">
          {jobs.map((job) => (
            <article
              key={job.title}
              className="grid grid-cols-[56px_minmax(0,1fr)] items-center gap-3 rounded-xl border border-[#e1e6e0] bg-white p-3 shadow-[0_2px_8px_rgba(23,33,27,0.025)] sm:grid-cols-[78px_minmax(0,1fr)_auto] sm:gap-4 sm:px-4"
            >
              <div className="flex min-h-[68px] flex-col items-center justify-center border-r border-[#edf0ec] pr-3">
                <CompanyMark mark={job.mark} className={job.markStyle} />
                <span className="mt-1 max-w-full text-center text-[9px] font-bold leading-tight text-[#17211b]">
                  {job.company.split(" ")[0]}
                </span>
              </div>
              <div className="min-w-0">
                <h3 className="truncate text-xs font-bold text-[#17211b] sm:text-sm">
                  {job.title}
                </h3>
                <p className="mt-0.5 truncate text-[10px] text-[#526258]">
                  {job.company}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[9px] text-[#68746d]">
                  <span className="flex items-center gap-0.5">
                    <Icon name="location" className="size-3" />
                    {job.location}
                  </span>
                  <span className="hidden h-3 border-l border-[#dce3dc] sm:block" />
                  <span className="flex items-center gap-1">
                    <Icon name="briefcase" className="size-3" />
                    {job.experience}
                  </span>
                  <span className="hidden h-3 border-l border-[#dce3dc] sm:block" />
                  <span>{job.salary}</span>
                  <span className="hidden h-3 border-l border-[#dce3dc] sm:block" />
                  <span className="flex items-center gap-1">
                    <Icon name="calendar" className="size-3" />
                    {job.posted}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {job.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-[#edf4ef] px-2 py-0.5 text-[9px] font-medium text-[#215c43]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#edf4ef] px-2 py-0.5 text-[9px] font-medium text-[#215c43]">
                  <Icon name="building" className="size-3" /> Company careers
                  page
                </span>
              </div>
              <div className="col-start-2 flex items-center justify-between gap-2 sm:col-start-auto sm:flex-col sm:items-end sm:justify-center sm:gap-8">
                <button
                  type="button"
                  aria-label={`Save ${job.title}`}
                  className="text-[#68746d] hover:text-[#2f7958] sm:order-1"
                >
                  <Icon name="bookmark" className="size-4" />
                </button>
                <button
                  type="button"
                  className="rounded-lg bg-[#215c43] px-3 py-2 text-[10px] font-bold text-white transition hover:bg-[#184a35] sm:order-2"
                >
                  View job <span aria-hidden="true">→</span>
                </button>
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
