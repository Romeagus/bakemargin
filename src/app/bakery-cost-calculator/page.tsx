import type { Metadata } from "next";
import { BakeMarginApp } from "@/components/BakeMarginApp";
import { SeoContentSection } from "@/components/SeoContentSection";

export const metadata: Metadata = {
  title: "Free Cottage Food & Sourdough Bakery Cost Calculator",
  description:
    "Calculate recipe costs, oven overhead, packaging, and profit margins for sourdough micro-bakeries, farmers markets, and US cottage food home bakers.",
  alternates: { canonical: "/bakery-cost-calculator" },
};

const BAKERY_FAQS = [
  {
    question: "How do I price sourdough loaves for a farmers market or porch pickup?",
    answer:
      "Account for specialty bread flour, starter maintenance flour, parchment rounds, window bread bags, required cottage food ingredient labels, high-heat Dutch oven electricity/gas overhead (typically 12%–15%), and hands-on mixing/shaping/scoring time. Most US micro-bakeries price standard artisan boules at $10–$14 and inclusion loaves at $13–$18.",
  },
  {
    question: "Does the PDF quote include a Cottage Food allergen disclaimer?",
    answer:
      "Yes. You can customize the Cottage Food & Allergen Notice directly in Step 5 to match your specific US state wording (e.g., Texas, Florida, California, Ohio) and BakeMargin saves it automatically for future quotes.",
  },
  {
    question: "Can I enter recipes in grams while buying flour in 5 lb or 25 lb bags?",
    answer:
      "Yes! That's built right in. Buy bread flour in 5 lb or 50 lb bags and enter your sourdough hydration formula in grams — BakeMargin converts weights cleanly to the exact cent.",
  },
];

export default function BakeryCostCalculatorPage() {
  return (
    <>
      <BakeMarginApp
        initialPreset="sourdough"
        heroEyebrow="Micro-Bakery & Cottage Food"
        heroTitle="Sourdough & home bakery cost calculator."
        heroSubtitle="Convert 5 lb flour bags into gram formulas, add oven overhead & bags, and price every loaf profitably."
      />
      <SeoContentSection
        heading="Built for US Cottage Food & Micro-Bakery Owners"
        intro="Whether you sell sourdough boules at Saturday farmers markets, cinnamon rolls via porch drops, or wholesale loaves to local coffee shops, knowing your exact cost per loaf protects your business as flour and butter prices fluctuate."
        formulaNote="Set Kitchen Overhead to 12%–15% for long high-heat sourdough bakes to cover electric/gas oven usage and parchment consumption."
        faqs={BAKERY_FAQS}
        canonicalPath="/bakery-cost-calculator"
      />
    </>
  );
}
