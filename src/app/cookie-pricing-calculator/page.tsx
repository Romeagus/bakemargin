import type { Metadata } from "next";
import { BakeMarginApp } from "@/components/BakeMarginApp";
import { SeoContentSection } from "@/components/SeoContentSection";

export const metadata: Metadata = {
  title: "Free Sugar Cookie Pricing Calculator (Per Dozen + Royal Icing)",
  description:
    "Calculate exact costs for custom decorated royal icing sugar cookies per dozen. Includes meringue powder, gel colors, heat-seal cello bags, bakery boxes, and decorating time.",
  alternates: { canonical: "/cookie-pricing-calculator" },
};

const COOKIE_FAQS = [
  {
    question: "How much should I charge per dozen for decorated sugar cookies?",
    answer:
      "In the US, beginner home cookiers typically start around $48–$60 per dozen for basic 2–3 color sets, while detailed character, floral, or airbrushed sets routinely run $66–$96+ per dozen. Because royal icing decorating is labor-intensive, tracking your exact decorating hours is essential.",
  },
  {
    question: "How do I price meringue powder, gel colors, and cello bags accurately?",
    answer:
      "Meringue powder and AmeriColor gel colors seem cheap per cookie until you track the whole jar. Enter the jar price and weight once — BakeMargin automatically calculates the exact fraction used in your batch, plus your heat-seal cellophane bags and window boxes.",
  },
  {
    question: "How do I quote custom cookie orders professionally over Instagram DM?",
    answer:
      "After dialing in your price above, download the Client Quote PDF and click 'Copy DM Quote' to paste a warm, clear summary with the per-dozen total, 50% retainer to hold their date, and pickup details.",
  },
];

export default function CookiePricingCalculatorPage() {
  return (
    <>
      <BakeMarginApp
        initialPreset="cookies"
        heroEyebrow="Custom Cookier Costing"
        heroTitle="Sugar cookie pricing calculator."
        heroSubtitle="2 dozen royal icing cookies with meringue powder, gel colors, heat-seal bags, boxes, and decorating hours."
      />
      <SeoContentSection
        heading="Price Your Custom Cookie Sets by Time, Not Just Dough"
        intro="For custom cookiers, flour and sugar are the smallest part of the order — mixing icing consistencies, bagging colors, flooding, detailing, and heat-sealing each cookie is where your real cost lives. BakeMargin makes sure your decorating hours actually get paid."
        formulaNote="Use the Yield field (24 cookies or 2 dozen) to display either price per cookie or price per dozen right on your client PDF quote."
        faqs={COOKIE_FAQS}
        canonicalPath="/cookie-pricing-calculator"
      />
    </>
  );
}
