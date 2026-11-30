"use client";

import { useState } from "react";

type StripeActionButtonProps = {
  action: "checkout" | "portal";
  className: string;
  children: React.ReactNode;
};

export function StripeActionButton({ action, className, children }: StripeActionButtonProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleClick() {
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/stripe/${action}`, { method: "POST" });
      const result: { url?: string; error?: string } = await response.json();
      if (!response.ok || !result.url) {
        throw new Error(result.error ?? "Could not open Stripe. Please try again.");
      }
      window.location.assign(result.url);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not open Stripe. Please try again.");
      setPending(false);
    }
  }

  return (
    <>
      <button type="button" onClick={handleClick} disabled={pending} className={className}>
        {pending ? "Opening Stripe..." : children}
      </button>
      {error && <p role="alert" className="mt-3 text-sm text-[#a34134]">{error}</p>}
    </>
  );
}
