import Link from "next/link";
import { BrandLogo } from "@/components/common/BrandLogo";

export const metadata = {
  title: "Terms of Service | Myvello",
  description: "Terms and conditions for using Myvello.",
};

export default function TermsOfServicePage() {
  const lastUpdated = "December 23, 2026";

  return (
    <div className="theme-auth min-h-screen bg-[#FDFBF7] text-[#141210]">
      <div className="h-1 w-full bg-gradient-to-r from-[#F59E0B] via-[#B45309] to-[#141210]" />

      <header className="max-w-3xl mx-auto px-5 sm:px-8 pt-8 pb-6 flex items-center justify-between gap-4 border-b border-amber-200/70">
        <BrandLogo className="h-8 w-auto" />
        <Link
          href="/privacy"
          className="text-xs font-bold text-amber-800 hover:text-[#141210] transition-colors"
        >
          Privacy Policy &rarr;
        </Link>
      </header>

      <main className="max-w-3xl mx-auto px-5 sm:px-8 py-10 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#141210]">
            Terms of Service
          </h1>
          <p className="text-xs font-semibold text-stone-500">
            Last updated: {lastUpdated}
          </p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed text-stone-700">
          <p>
            By creating an account or using <strong>Myvello</strong>{" "}
            (myvello.app), you agree to these Terms of Service. If you do not
            agree, please do not use the platform.
          </p>
        </section>

        <section className="space-y-2.5 text-sm leading-relaxed text-stone-700">
          <h2 className="text-lg font-extrabold text-[#141210]">
            1. Use of the Service
          </h2>
          <p>
            Myvello is a personal and family record-keeping application for
            tracking EMIs, subscriptions, vehicles, reminders, and documents. You
            are responsible for the accuracy of the information you enter and for
            keeping your login credentials secure.
          </p>
        </section>

        <section className="space-y-2.5 text-sm leading-relaxed text-stone-700">
          <h2 className="text-lg font-extrabold text-[#141210]">
            2. Account Authentication
          </h2>
          <p>
            You may authenticate via email/password, Google Sign-In, or WhatsApp
            phone verification. You agree not to create fraudulent accounts,
            impersonate others, or abuse our verification systems.
          </p>
        </section>

        <section className="space-y-2.5 text-sm leading-relaxed text-stone-700">
          <h2 className="text-lg font-extrabold text-[#141210]">
            3. Your Data &amp; Content
          </h2>
          <p>
            You retain full ownership of the records and files you upload to
            Myvello. Your records are private by default unless you choose to
            share them with invited family members or via temporary share links.
          </p>
        </section>

        <section className="space-y-2.5 text-sm leading-relaxed text-stone-700">
          <h2 className="text-lg font-extrabold text-[#141210]">
            4. Not Financial or Legal Advice
          </h2>
          <p>
            Myvello is an organizational and tracking tool only. Calculations,
            due schedules, and reminders are provided for convenience and do not
            constitute financial, tax, or legal advice.
          </p>
        </section>

        <section className="space-y-2.5 text-sm leading-relaxed text-stone-700">
          <h2 className="text-lg font-extrabold text-[#141210]">
            5. Availability &amp; Changes
          </h2>
          <p>
            We strive to keep Myvello reliable and secure, but we may update
            features, perform maintenance, or revise these terms from time to
            time. Continued use of Myvello constitutes acceptance of any updated
            terms.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-stone-700">
          <h2 className="text-lg font-extrabold text-[#141210]">6. Contact</h2>
          <p>
            For questions regarding these Terms, contact us at{" "}
            <a
              href="mailto:myvelloapp@gmail.com"
              className="font-bold text-amber-800 hover:underline"
            >
              myvelloapp@gmail.com
            </a>
            .
          </p>
        </section>
      </main>

      <footer className="max-w-3xl mx-auto px-5 sm:px-8 py-8 border-t border-amber-200/70 text-xs text-stone-500 flex flex-wrap items-center justify-between gap-3">
        <span>&copy; {new Date().getFullYear()} Myvello. All rights reserved.</span>
        <div className="flex items-center gap-4">
          <Link href="/privacy" className="hover:text-[#141210] font-semibold">
            Privacy Policy
          </Link>
          <Link href="/login" className="hover:text-[#141210] font-semibold">
            Sign In
          </Link>
        </div>
      </footer>
    </div>
  );
}
