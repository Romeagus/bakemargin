import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms, Privacy & Refund Policy",
  description:
    "BakeMargin Terms of Service, local-first Privacy Policy, and 14-day Refund Policy.",
  alternates: { canonical: "/legal" },
};

export default function LegalPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111110] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to BakeMargin
      </Link>

      <h1 className="mt-4 text-3xl font-bold tracking-[-0.03em] text-[#111110]">
        Terms, Privacy &amp; Refund Policy
      </h1>
      <p className="mt-1.5 text-xs text-[#6A6964]">Last updated: December 9, 2026</p>

      <div className="mt-8 space-y-8 rounded-2xl border border-[#E6E4DF] bg-white p-6 text-sm leading-relaxed text-[#6A6964] sm:p-8">
        <section id="terms">
          <h2 className="text-base font-bold text-[#111110]">1. Terms of Service</h2>
          <p className="mt-2">
            BakeMargin provides web-based recipe costing calculations and client quote PDF
            generation tools for independent bakers and cottage food businesses. All pricing
            outputs, ingredient estimates, and cottage food allergen text are informational
            templates — you remain responsible for verifying final prices, tax obligations,
            and compliance with your local state cottage food laws before quoting clients.
          </p>
          <p className="mt-2">
            BakeMargin Pro (&ldquo;Founders Lifetime Pass&rdquo;) is a one-time payment of
            $24 USD granting personal/single-bakery commercial use of Pro features (white-label
            PDF branding, custom logo upload, unlimited local saved recipes, JSON export/import,
            batch scaling, and client DM scripts). License keys are non-transferable and may not
            be resold or publicly shared.
          </p>
        </section>

        <section id="privacy" className="border-t border-[#F0EFEA] pt-6">
          <h2 className="text-base font-bold text-[#111110]">
            2. Privacy Policy (Local-First)
          </h2>
          <p className="mt-2">
            BakeMargin is designed to respect your privacy. Your recipes, ingredient prices,
            client names, bakery branding, and uploaded logos are stored locally in your web
            browser (<code className="rounded bg-[#F2F1EE] px-1 text-xs">localStorage</code>) and
            are never uploaded to our servers. PDF quotes are generated 100% inside your browser.
          </p>
          <p className="mt-2">
            When you activate a BakeMargin Pro license key, only the license key string is sent
            to our payment provider (Merchant of Record) strictly to verify that the key is valid.
            Payment processing, billing receipts, and sales tax handling are securely managed by
            our Merchant of Record checkout partner. We never see or store your credit card
            details.
          </p>
        </section>

        <section id="refunds" className="border-t border-[#F0EFEA] pt-6">
          <h2 className="text-base font-bold text-[#111110]">
            3. 14-Day No-Questions Refund Policy
          </h2>
          <p className="mt-2">
            If BakeMargin Pro doesn&apos;t save you time or help you price your baked goods more
            profitably, reply to your purchase confirmation receipt within{" "}
            <strong className="text-[#111110]">14 days of purchase</strong> for a full 100%
            refund. Once refunded, the associated license key is deactivated.
          </p>
        </section>
      </div>
    </main>
  );
}
