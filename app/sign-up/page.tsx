import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getCurrentSession } from "@/lib/auth";

export default function SignUpPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-[#68746d]">Loading sign-up...</div>}>
      <SignUpContent />
    </Suspense>
  );
}

async function SignUpContent() {
  if (await getCurrentSession()) redirect("/app");
  return <AuthForm mode="sign-up" />;
}
