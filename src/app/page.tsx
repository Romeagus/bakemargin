import type { Metadata } from "next";
import { BakeMarginApp } from "@/components/BakeMarginApp";
import { SeoContentSection } from "@/components/SeoContentSection";

export const metadata: Metadata = {
  title: "Free Home Bakery Pricing & PDF Quote Calculator",
  description:
    "Calculate exact recipe costs in US cups, sticks, oz, and lb — add packaging, hourly labor, overhead & profit margin, then download a clean client PDF quote in seconds.",
  alternates: { canonical: "/" },
};

const HOME_FAQS = [
  {
    question: "How much should a home baker charge for custom orders?",
    answer:
      "A profitable US home baker covers four layers before profit: exact ingredient cost (including butter, fillings, and food coloring), packaging (cake boards, tall boxes, cookie bags, stickers), your own hourly labor ($20–$35/hr), and 10%–15% kitchen overhead. On top of that total base cost, add a 30%–40% business profit margin so your bakery can actually grow.",
  },
  {
    question: "Why doesn't the '3× ingredients' rule work for custom cakes or royal icing cookies?",
    answer:
      "Multiplying ingredients by 3 ignores decorating time. Two dozen custom royal icing sugar cookies might only use $14 in flour, butter, and powdered sugar, yet take 4 hours to bake, mix icing, flood, and detail. At 3× ingredients ($42), you'd earn under $7 an hour before boxes and electricity.",
  },
  {
    question: "Does BakeMargin convert US cups to pounds and ounces automatically?",
    answer:
      "Yes. Store prices are listed by package weight (like a 5 lb bag of flour or a 4-stick box of butter) while recipes use cups, tablespoons, or teaspoons. BakeMargin uses real baking ingredient densities (120g/cup for all-purpose flour, 200g/cup for white sugar, 227g/cup for butter) so your per-recipe cost stays accurate to the penny.",
  },
  {
    question: "Will my clients see my ingredient costs or profit margin on the PDF quote?",
    answer:
      "Never. The downloadable Client Quote PDF only shows your bakery name, client and event details, order description, total estimate, 50% retainer deposit due, remaining balance, and your cottage food & cancellation policies.",
  },
  {
    question: "Do I need an account or monthly subscription to use BakeMargin?",
    answer:
      "No. The core calculator and Client PDF Quote generator are 100% free with zero signup. Your recipes stay saved locally on your device. If you want white-label PDFs with your own logo, unlimited saved recipes, pan scaling, and all DM scripts, BakeMargin Pro is a one-time $24 Founders Pass with no monthly fee.",
  },
];

export default function HomePage() {
  return (
    <>
      <BakeMarginApp
        initialPreset="cake"
        heroEyebrow="US Home Bakery Costing · No Signup"
        heroTitle="Price every bake for real profit."
        heroSubtitle="Exact US cup-to-pound costing, instant underpricing reality check, and client-ready PDF quotes with 50% retainers."
      />
      <SeoContentSection
        heading="Stop Guessing Your Cake & Cookie Prices"
        intro="Most home bakers underprice by $30 to $80 per custom order because boxes, cake drums, vanilla extract, utilities, and decorating hours quietly vanish when you quote from your head. BakeMargin turns your recipe into a confident number and a client-ready PDF."
        formulaNote="Because profit margin is calculated on the final selling price (not just a simple markup on ingredients), a 35% target margin ensures 35 cents of every dollar left over after materials, labor, and utilities stays in your bakery account."
        faqs={HOME_FAQS}
        canonicalPath="/"
      />
    </>
  );
}
