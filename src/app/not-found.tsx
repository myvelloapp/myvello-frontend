import Link from "next/link";
import { BrandLogo } from "@/components/common/BrandLogo";

export default function NotFound() {
  return (
    <div className="min-h-dvh w-full bg-[#FDFBF7] flex items-center justify-center p-5">
      <div className="w-full max-w-md rounded-3xl bg-white border border-[#E7E5E0] shadow-[0_12px_40px_-8px_rgba(20,18,16,0.08)] p-7 sm:p-8 text-center space-y-5">
        <div className="flex justify-center">
          <BrandLogo className="h-9 w-auto" href="/dashboard" />
        </div>
        <div className="space-y-1.5">
          <p className="text-4xl font-black text-[#B45309] tracking-tight tabular-nums">404</p>
          <h1 className="text-lg sm:text-xl font-black text-[#141210] tracking-tight">
            Page not found
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 leading-relaxed">
            The page you&apos;re looking for doesn&apos;t exist or may have moved.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="h-11 px-6 rounded-xl btn-gradient-obsidian text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
