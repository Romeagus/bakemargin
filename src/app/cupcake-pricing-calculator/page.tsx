import type { Metadata } from "next";
import { BakeMarginApp } from "@/components/BakeMarginApp";
import { SeoContentSection } from "@/components/SeoContentSection";

export const metadata: Metadata = {
  title: "Free Cupcake Pricing Calculator for Home Bakers (Per Dozen)",
  description:
    "Calculate exact costs for gourmet cupcakes per dozen including batter, high-swirl buttercream, liners, 12-count cupcake boxes + inserts, labor, and profit margin.",
  alternates: { canonical: "/cupcake-pricing-calculator" },
};

const CUPCAKE_FAQS = [
  {
    question: "How much should a home baker charge for a dozen gourmet cupcakes?",
    answer:
      "Most US cottage food bakers price classic buttercream swirl cupcakes at $36–$48 per dozen, and filled or custom-topped floral/fondant cupcakes at $48–$65+ per dozen. Always include your 12-count box with insert ($1.50–$2.25) and greaseproof liners.",
  },
  {
    question: "Why do cupcakes use more buttercream than expected?",
    answer:
      "High bakery-style piped swirls typically use 1.5 to 2 oz of buttercream per cupcake — meaning 24 cupcakes easily take 2 to 4 sticks of butter and 4–5 cups of powdered sugar just for frosting. BakeMargin separates your exact butter and sugar usage so frosting never eats your margin.",
  },
  {
    question: "Can I use BakeMargin to quote mixed orders of cakes and cupcakes?",
    answer:
      "Yes! Save each recipe separately in your local recipe book so you can re-quote standard dozens in seconds, or adjust yield and design notes directly in the PDF Quote Studio.",
  },
];

export default function CupcakePricingCalculatorPage() {
  return (
    <>
      <BakeMarginApp
        initialPreset="cupcakes"
        heroEyebrow="Gourmet Cupcake Costing"
        heroTitle="Cupcake pricing calculator."
        heroSubtitle="24 gourmet swirl cupcakes (2 dozen) with buttercream, liners, 12-count insert boxes, and instant PDF quotes."
      />
      <SeoContentSection
        heading="Know Your Exact Profit Per Dozen Cupcakes"
        intro="Cupcakes look fast to bake, but piping buttercream, adding custom sprinkles or fillings, assembling box inserts, and washing bowls still take real time. Dial in your per-cupcake and per-dozen pricing in under a minute."
        formulaNote="Switch Yield Qty to '2' and Unit Label to 'dozens' if you prefer to show a per-dozen rate on your client quote instead of a per-cupcake price."
        faqs={CUPCAKE_FAQS}
        canonicalPath="/cupcake-pricing-calculator"
      />
    </>
  );
}
