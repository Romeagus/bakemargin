import Link from "next/link";
import { PRESET_META } from "@/lib/presets";

export interface FaqItem {
  question: string;
  answer: string;
}

interface SeoContentSectionProps {
  heading: string;
  intro: string;
  formulaNote: string;
  faqs: FaqItem[];
  canonicalPath: string;
}

export function SeoContentSection({
  heading,
  intro,
  formulaNote,
  faqs,
  canonicalPath,
}: SeoContentSectionProps) {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://bakemargin.vercel.app"
  ).replace(/\/$/, "");

  const softwareJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "BakeMargin — Home Bakery Pricing & Quote Calculator",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: `${siteUrl}${canonicalPath}`,
    offers: [
      {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        description: "Free bakery recipe costing calculator and PDF client quotes",
      },
      {
        "@type": "Offer",
        price: "24",
        priceCurrency: "USD",
        description:
          "BakeMargin Pro Founders Lifetime Pass — white-label PDFs, unlimited recipes, batch scaler",
      },
    ],
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <section className="mx-auto mt-16 max-w-6xl border-t border-[#E6E4DF] px-4 pt-14 pb-20 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6A6964]">
            Pricing Formula
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-[-0.03em] text-[#111110]">
            {heading}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#6A6964]">{intro}</p>

          <div className="mt-5 rounded-xl border border-[#E6E4DF] bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#111110]">
              True Profit Margin Formula
            </p>
            <p className="font-mono-num mt-2 text-xs text-[#111110]">
              Base Cost = (Ingredients + Packaging + Labor) × (1 + Overhead %)
            </p>
            <p className="font-mono-num mt-1 text-xs font-semibold text-emerald-700">
              Selling Price = Base Cost ÷ (1 − Profit Margin %)
            </p>
            <p className="mt-2.5 text-xs leading-relaxed text-[#6A6964]">
              {formulaNote}
            </p>
          </div>

          <div className="mt-6">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6A6964]">
              Specialized Tools
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <Link
                href="/"
                className="rounded-lg border border-[#E6E4DF] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] transition hover:border-[#111110]"
              >
                All-in-One
              </Link>
              {PRESET_META.map((item) => (
                <Link
                  key={item.slug}
                  href={item.route}
                  className="rounded-lg border border-[#E6E4DF] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] transition hover:border-[#111110]"
                >
                  {item.shortLabel}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6A6964]">
            FAQ
          </p>
          <div className="mt-3 divide-y divide-[#E6E4DF] rounded-xl border border-[#E6E4DF] bg-white">
            {faqs.map((faq) => (
              <details key={faq.question} className="group p-5" open={faq === faqs[0]}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[#111110]">
                  <span>{faq.question}</span>
                  <span className="text-base font-normal text-[#6A6964] transition group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-[#6A6964]">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
