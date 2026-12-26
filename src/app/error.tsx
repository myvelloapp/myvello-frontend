"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw, Home } from "lucide-react";

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled route error:", error);
  }, [error]);

  return (
    <div className="min-h-dvh w-full bg-[#FDFBF7] flex items-center justify-center p-5">
      <div className="w-full max-w-md rounded-3xl bg-white border border-[#E7E5E0] shadow-[0_12px_40px_-8px_rgba(20,18,16,0.08)] p-7 sm:p-8 text-center space-y-5">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-black text-[#141210] tracking-tight">
            Something went wrong
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 leading-relaxed">
            An unexpected error interrupted this page. Your saved records remain safe and encrypted.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => reset()}
            className="flex-1 h-11 rounded-xl btn-gradient-obsidian text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Try Again</span>
          </button>
          <Link
            href="/dashboard"
            className="flex-1 h-11 rounded-xl border border-[#E7E5E0] bg-[#FAF8F4] hover:bg-stone-100 text-[#141210] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" />
            <span>Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
