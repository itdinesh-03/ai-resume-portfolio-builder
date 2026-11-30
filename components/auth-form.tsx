"use client";

import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";

type AuthFormProps = { mode: "sign-in" | "sign-up" };

function getCallbackURL() {
  const callbackURL = new URLSearchParams(window.location.search).get("callbackURL");
  return callbackURL?.startsWith("/app") && !callbackURL.startsWith("//")
    ? callbackURL
    : "/app";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const isSignUp = mode === "sign-up";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setPending(true);
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    try {
      const result = isSignUp
        ? await authClient.signUp.email({ name, email, password })
        : await authClient.signIn.email({ email, password });

      if (result.error) {
        setError(result.error.message || (isSignUp ? "Could not create your account." : "Email or password is incorrect."));
        return;
      }

      router.replace(getCallbackURL());
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Authentication failed. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-[#f5f7f4] px-5 py-10 text-[#1a261f]">
      <div className="fixed right-5 top-5">
        <ThemeToggle />
      </div>
      <section className="w-full max-w-md rounded-2xl border border-[#e1e6e0] bg-white p-7 shadow-sm sm:p-9">
        <BrandLogo />
        <h1 className="mt-8 text-3xl font-black">{isSignUp ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-2 text-sm leading-6 text-[#68746d]">
          {isSignUp ? "Sign up to start building your resume." : "Sign in to continue to your workspace."}
        </p>

        <form onSubmit={submit} className="mt-7 space-y-4">
          {isSignUp && (
            <label className="block text-sm font-bold text-[#425148]">
              Full name
              <input name="name" autoComplete="name" minLength={2} maxLength={100} required className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-3 text-sm font-normal outline-none focus:border-[#2f7958]" />
            </label>
          )}
          <label className="block text-sm font-bold text-[#425148]">
            Email
            <input name="email" type="email" autoComplete="email" maxLength={254} required className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-3 text-sm font-normal outline-none focus:border-[#2f7958]" />
          </label>
          <label className="block text-sm font-bold text-[#425148]">
            Password
            <input name="password" type="password" autoComplete={isSignUp ? "new-password" : "current-password"} minLength={8} maxLength={128} required className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-3 text-sm font-normal outline-none focus:border-[#2f7958]" />
            {isSignUp && <span className="mt-1 block text-xs font-normal text-[#879087]">Use at least 8 characters.</span>}
          </label>
          {error && <p role="alert" className="rounded-lg bg-[#fff1ee] px-3 py-2 text-sm text-[#a34134]">{error}</p>}
          <button type="submit" disabled={pending} className="w-full rounded-lg bg-[#215c43] px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60">
            {pending ? "Please wait..." : isSignUp ? "Sign up" : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#68746d]">
          {isSignUp ? "Already have an account?" : "New to CareerCraft?"}{" "}
          <Link href={isSignUp ? "/sign-in" : "/sign-up"} className="font-bold text-[#215c43] hover:underline">
            {isSignUp ? "Sign in" : "Create account"}
          </Link>
        </p>
      </section>
    </main>
  );
}
