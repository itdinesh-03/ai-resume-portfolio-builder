"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const signOut = async () => {
    setPending(true);
    setError("");
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setError(result.error.message || "Could not sign out. Please try again.");
        return;
      }
      router.replace("/sign-in");
      router.refresh();
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : "Could not sign out. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="text-right">
      <button onClick={signOut} disabled={pending} className="text-xs font-bold text-[#68746d] hover:text-[#215c43] disabled:opacity-60">
        {pending ? "Signing out..." : "Sign out"}
      </button>
      {error && <p role="alert" className="absolute right-5 top-14 rounded bg-white p-2 text-xs text-[#b3402f] shadow">{error}</p>}
    </div>
  );
}
