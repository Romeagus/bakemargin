import type { Metadata } from "next";
import { BakeMarginApp } from "@/components/BakeMarginApp";
import { SeoContentSection } from "@/components/SeoContentSection";

export const metadata: Metadata = {
  title: "Free Custom Cake Pricing Calculator & PDF Quote Generator",
  description:
    "Price 6-inch, 8-inch, 10-inch, and tiered custom cakes accurately. Includes buttercream, fillings, cake drums, tall boxes, decorating hours, and downloadable client PDF quotes.",
  alternates: { canonical: "/cake-pricing-calculator" },
};

const CAKE_FAQS = [
  {
    question: "How much should I charge for an 8-inch 3-layer custom cake in the US?",
    answer:
      "Most US home bakers charge between $110 and $185+ for an 8-inch 3-layer custom buttercream cake (20–24 party servings), depending on fillings, floral toppers, and decorating time. Use the preset above with your real local butter, drum, box, and hourly rate to find your exact profitable floor.",
  },
  {
    question: "How do I scale a 6-inch cake recipe price up to an 8-inch or 10-inch cake?",
    answer:
      "An 8-inch round pan holds roughly 1.78× the volume of a 6-inch round pan, and a 10-inch pan holds roughly 1.56× an 8-inch pan. BakeMargin Pro's built-in Cake Pan Scaler multiplies your ingredients, packaging, and decorating time in one click.",
  },
  {
    question: "Should home bakers charge a 50% deposit on custom cakes?",
    answer:
      "Yes — a 50% non-refundable retainer to reserve the event date is the industry standard for US cottage food bakers, with the remaining 50% due 48 hours to 7 days before pickup. BakeMargin calculates both amounts automatically on every client PDF quote.",
  },
  {
    question: "What packaging costs do cake decorators forget most often?",
    answer:
      "Heavy 1/2-inch cake drums ($1.50–$2.50 each), tall window boxes for 3-layer cakes ($2–$3.50), support dowels/boba straws, piping bags, and parchment rounds easily add $5–$10 per cake order.",
  },
];

export default function CakePricingCalculatorPage() {
  return (
    <>
      <BakeMarginApp
        initialPreset="cake"
        heroEyebrow="Custom Cake Costing & Quotes"
        heroTitle="Custom cake pricing calculator."
        heroSubtitle="Preloaded with an 8-inch 3-layer celebration cake (24 servings), buttercream, drum, tall box, and decorating hours."
      />
      <SeoContentSection
        heading="How to Price Custom Cakes Without Burning Out"
        intro="Whether you bake vintage Lambeth cakes, tiered wedding cakes, or kids' birthday cakes from your home kitchen, pricing by 'what the local grocery store charges' is the fastest way to work for $6 an hour. BakeMargin calculates your real price per serving and effective hourly wage."
        formulaNote="Try entering what you currently charge in the 'Reality Check' box above — you'll immediately see your true hourly take-home pay after butter, drums, boxes, and oven time."
        faqs={CAKE_FAQS}
        canonicalPath="/cake-pricing-calculator"
      />
    </>
  );
}
