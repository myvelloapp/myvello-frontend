import { TopRightFlowingWaves, BottomLeftFlowingWaves } from "@/components/layout/AppWaveBackground";
import { ForgotPasswordSkeleton } from "./page";

export default function ForgotPasswordLoading() {
  return (
    <div className="theme-auth min-h-dvh lg:h-dvh lg:overflow-hidden w-full flex flex-col lg:flex-row bg-[#FDFBF7] relative overflow-x-hidden select-none">
      {/* Left Column: Form Section Skeleton */}
      <div className="w-full lg:w-[460px] xl:w-[500px] 2xl:w-[560px] shrink-0 min-h-dvh lg:h-dvh bg-[#FDFBF7] relative flex flex-col justify-between px-4 sm:px-8 lg:px-10 xl:px-12 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,calc(1rem+env(safe-area-inset-bottom)))] overflow-y-auto overflow-x-hidden">
        <div aria-hidden="true" className="fixed inset-0 lg:absolute lg:inset-0 pointer-events-none z-0 overflow-hidden bg-[#FDFBF7]">
          <div className="absolute inset-0 opacity-85 bg-[radial-gradient(ellipse_80%_80%_at_50%_45%,#FFFFFF_0%,#FDFBF7_100%)]" />
          <TopRightFlowingWaves theme="obsidian" gradientPrefix="auth-fp-load" className="lg:w-full" />
          <BottomLeftFlowingWaves theme="obsidian" gradientPrefix="auth-fp-load" className="lg:w-full" />
        </div>

        {/* Mobile Brand Header Band */}
        <div
          aria-hidden="true"
          className="lg:hidden absolute top-0 inset-x-0 h-[calc(max(1rem,env(safe-area-inset-top))+30px)] sm:h-[calc(max(1rem,env(safe-area-inset-top))+22px)] bg-theme-gradient overflow-hidden z-[1] pointer-events-none shadow-[0_6px_18px_-8px_rgba(18,11,5,0.35)] border-b border-amber-400/20"
        >
          <div className="absolute inset-0 bg-auth-pattern" style={{ backgroundSize: "680px" }} />
        </div>

        {/* Top Header Placeholder */}
        <div className="relative z-10 pt-2 sm:pt-0">
          <div className="w-11 h-11 rounded-[14px] sm:rounded-[16px] bg-white/80 border border-[#E7E5E0]" />
        </div>

        {/* Skeleton Form */}
        <div className="relative z-10 my-auto">
          <ForgotPasswordSkeleton />
        </div>

        {/* Empty bottom space to balance vertical alignment */}
        <div className="relative z-10 h-4 sm:h-6" />
      </div>

      {/* Right Column: Fixed Brand Gradient Background with Pattern Overlay (Desktop Only) */}
      <div className="hidden lg:flex flex-1 relative z-10 overflow-hidden min-h-dvh lg:h-dvh bg-theme-gradient flex-col justify-between p-10 xl:p-14 2xl:p-16 text-white select-none">
        <div className="absolute inset-0 bg-auth-pattern" />
      </div>
    </div>
  );
}
