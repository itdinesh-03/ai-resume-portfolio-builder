import Link from "next/link";

export function BrandMark({ className = "size-9" }: { className?: string }) {
  return (
    <img
      aria-hidden="true"
      src="/careercraft-logo.png"
      alt=""
      className={className}
    />
  );
}

export function BrandLogo({
  href = "/",
  className = "text-lg",
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link href={href} className={`flex items-center gap-2 font-black ${className}`}>
      <BrandMark />
      <span>CareerCraft</span>
    </Link>
  );
}
