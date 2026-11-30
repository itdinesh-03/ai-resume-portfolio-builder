import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getCurrentSession } from "@/lib/auth";

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-[#68746d]">Loading sign-in...</div>}>
      <SignInContent />
    </Suspense>
  );
}

async function SignInContent() {
  if (await getCurrentSession()) redirect("/app");
  return <AuthForm mode="sign-in" />;
}
