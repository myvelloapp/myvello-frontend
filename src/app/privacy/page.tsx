import Link from "next/link";
import { BrandLogo } from "@/components/common/BrandLogo";

export const metadata = {
  title: "Privacy Policy | Myvello",
  description:
    "How Myvello collects, uses, protects, and deletes your personal data.",
};

export default function PrivacyPolicyPage() {
  const lastUpdated = "December 23, 2026";

  return (
    <div className="theme-auth min-h-screen bg-[#FDFBF7] text-[#141210]">
      <div className="h-1 w-full bg-gradient-to-r from-[#F59E0B] via-[#B45309] to-[#141210]" />

      <header className="max-w-3xl mx-auto px-5 sm:px-8 pt-8 pb-6 flex items-center justify-between gap-4 border-b border-amber-200/70">
        <BrandLogo className="h-8 w-auto" />
        <Link
          href="/terms"
          className="text-xs font-bold text-amber-800 hover:text-[#141210] transition-colors"
        >
          Terms of Service &rarr;
        </Link>
      </header>

      <main className="max-w-3xl mx-auto px-5 sm:px-8 py-10 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#141210]">
            Privacy Policy
          </h1>
          <p className="text-xs font-semibold text-stone-500">
            Last updated: {lastUpdated}
          </p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed text-stone-700">
          <p>
            Myvello (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) helps you organize
            your personal and family records in one place &mdash; including EMIs,
            subscriptions, vehicles, and private documents. This Privacy Policy
            explains what information we collect, how we use it, and how you can
            control or delete your data.
          </p>
        </section>

        <section className="space-y-2.5 text-sm leading-relaxed text-stone-700">
          <h2 className="text-lg font-extrabold text-[#141210]">
            1. Information We Collect
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Account Information:</strong> Name, email address,
              preferred currency, timezone, and optional profile photo when you
              sign up with email or Google Sign-In.
            </li>
            <li>
              <strong>WhatsApp Phone Verification:</strong> If you choose to
              sign up or sign in with WhatsApp, we collect your WhatsApp phone
              number and receive the one-time verification message you send via
              WhatsApp Cloud API solely to confirm phone ownership and prevent
              fake accounts.
            </li>
            <li>
              <strong>Financial &amp; Record Data You Add:</strong> EMI plans,
              subscription details, vehicle records, payment histories, and
              documents you voluntarily upload to your private vault.
            </li>
          </ul>
        </section>

        <section className="space-y-2.5 text-sm leading-relaxed text-stone-700">
          <h2 className="text-lg font-extrabold text-[#141210]">
            2. How We Use Your Information
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>To create, authenticate, and secure your Myvello account.</li>
            <li>
              To display your EMIs, subscriptions, vehicles, reminders, and
              documents inside your private or shared family workspace.
            </li>
            <li>
              To send essential account communications such as email OTP
              verification codes and password reset instructions.
            </li>
            <li>
              We <strong>do not sell</strong> your personal data to third
              parties or advertisers.
            </li>
          </ul>
        </section>

        <section className="space-y-2.5 text-sm leading-relaxed text-stone-700">
          <h2 className="text-lg font-extrabold text-[#141210]">
            3. Privacy &amp; Security
          </h2>
          <p>
            Your records are private by default and accessible only to you (and
            family group members you explicitly invite or temporary share links
            you generate). Uploaded files are encrypted at rest, and all API
            communication uses HTTPS encryption.
          </p>
        </section>

        <section className="space-y-2.5 text-sm leading-relaxed text-stone-700">
          <h2 className="text-lg font-extrabold text-[#141210]">
            4. Third-Party Services
          </h2>
          <p>
            We rely on trusted infrastructure providers only as needed to run
            the service:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Google Sign-In:</strong> Optional OAuth authentication.
            </li>
            <li>
              <strong>Meta WhatsApp Cloud API:</strong> Optional inbound
              reverse-OTP verification when you choose to continue with
              WhatsApp.
            </li>
            <li>
              <strong>Transactional Email (SMTP):</strong> For account
              verification codes and password resets.
            </li>
          </ul>
        </section>

        <section
          id="data-deletion"
          className="space-y-2.5 text-sm leading-relaxed text-stone-700 bg-white border border-amber-200/80 rounded-2xl p-5"
        >
          <h2 className="text-lg font-extrabold text-[#141210]">
            5. User Data Deletion Instructions
          </h2>
          <p>
            You can request full deletion of your Myvello account and all
            associated personal data (including your verified email, WhatsApp
            phone number, EMIs, subscriptions, vehicles, and uploaded documents)
            at any time:
          </p>
          <ol className="list-decimal pl-5 space-y-1.5">
            <li>
              Send an email to{" "}
              <a
                href="mailto:myvelloapp@gmail.com?subject=Myvello%20Data%20Deletion%20Request"
                className="font-bold text-amber-800 hover:underline"
              >
                myvelloapp@gmail.com
              </a>{" "}
              with the subject <strong>&ldquo;Myvello Data Deletion Request&rdquo;</strong>.
            </li>
            <li>
              Include the email address or WhatsApp phone number linked to your
              Myvello account.
            </li>
            <li>
              We will verify ownership and permanently delete your account data
              within <strong>7 business days</strong>.
            </li>
          </ol>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-stone-700">
          <h2 className="text-lg font-extrabold text-[#141210]">6. Contact Us</h2>
          <p>
            If you have any questions about this Privacy Policy, please contact
            us at{" "}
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
          <Link href="/terms" className="hover:text-[#141210] font-semibold">
            Terms of Service
          </Link>
          <Link href="/login" className="hover:text-[#141210] font-semibold">
            Sign In
          </Link>
        </div>
      </footer>
    </div>
  );
}
