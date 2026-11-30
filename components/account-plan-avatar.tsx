export function AccountPlanAvatar({
  initials,
  isPro,
  name,
}: {
  initials: string;
  isPro: boolean;
  name: string;
}) {
  const planLabel = isPro ? "Pro" : "Free";

  return (
    <span
      role="img"
      aria-label={`${name || "Account"}, ${planLabel} plan`}
      title={`${planLabel} plan`}
      className="account-plan-avatar relative inline-grid size-9 shrink-0 place-items-center rounded-full text-xs font-black"
    >
      {initials || "U"}
      <span
        aria-hidden="true"
        className={`account-plan-badge account-plan-badge-${isPro ? "pro" : "free"} absolute -right-3 -top-1 z-10 inline-flex items-center gap-0.5 rounded-full border px-1.5 py-[3px] text-[8px] font-black leading-none tracking-wide shadow-sm`}
      >
        {isPro ? (
          <svg viewBox="0 0 16 16" fill="currentColor" className="size-2.5">
            <path d="M2 4.5 5.2 7 8 2.5 10.8 7 14 4.5l-1 8H3l-1-8Z" />
          </svg>
        ) : (
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-2.5">
            <circle cx="8" cy="5" r="2.25" />
            <path strokeLinecap="round" d="M3.5 13c.3-2.1 2-3.5 4.5-3.5s4.2 1.4 4.5 3.5" />
          </svg>
        )}
        {isPro ? "PRO" : "FREE"}
      </span>
    </span>
  );
}
