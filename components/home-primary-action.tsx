import Link from "next/link";
import { Suspense } from "react";
import { getCurrentSession } from "@/lib/auth";

export function HomePrimaryAction() {
  return (
    <Suspense fallback={<span aria-hidden="true" className="inline-block h-[50px] w-[210px] rounded-lg bg-[#215c43]/40" />}>
      <SessionPrimaryAction />
    </Suspense>
  );
}

async function SessionPrimaryAction() {
  const session = await getCurrentSession();

  return session ? (
    <Link href="/app" className="rounded-lg bg-[#215c43] px-5 py-3.5 text-sm font-bold text-white shadow-[0_10px_25px_rgba(33,92,67,.18)]">
      Build my resume
    </Link>
  ) : (
    <Link href="/sign-up" className="rounded-lg bg-[#215c43] px-5 py-3.5 text-sm font-bold text-white shadow-[0_10px_25px_rgba(33,92,67,.18)]">
      Create your resume — free
    </Link>
  );
}
