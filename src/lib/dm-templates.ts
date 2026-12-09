import type { BrandSettings, CostBreakdown, QuoteDetails, Recipe } from "./types";
import { formatCurrency } from "./units";

export interface DmScript {
  id: string;
  title: string;
  subtitle: string;
  isPro: boolean;
  body: string;
}

export function buildDmScripts(
  recipe: Recipe,
  costs: CostBreakdown,
  brand: BrandSettings,
  quote: QuoteDetails
): DmScript[] {
  const client = quote.clientName.trim() || "there";
  const bakery = brand.bakeryName.trim() || "my home bakery";
  const datePart = quote.eventDate
    ? ` for ${new Date(quote.eventDate + "T12:00:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })}`
    : "";

  const deliveryLine =
    costs.deliveryOrRushFee > 0
      ? `\n• ${quote.fulfillment} / Rush Fee: ${formatCurrency(costs.deliveryOrRushFee)}`
      : "";

  return [
    {
      id: "quote-send",
      title: "Send Quote (Instagram DM / SMS)",
      subtitle: "Ready to paste right after downloading the PDF",
      isPro: false,
      body: `Hi ${client}! Thanks so much for reaching out to ${bakery} ✨\n\nHere's your custom quote${datePart}:\n• Order: ${recipe.name} (${recipe.yieldCount} ${recipe.yieldLabel})${deliveryLine}\n• Total: ${formatCurrency(costs.grandTotal)}\n• ${recipe.depositPct}% Retainer to hold your date: ${formatCurrency(costs.depositAmount)}\n• Remaining balance at ${quote.fulfillment.toLowerCase()}: ${formatCurrency(costs.balanceDue)}\n\nI've also attached a full PDF quote with all the details. This quote is valid for ${quote.validDays} days — let me know if you'd like to lock in your spot!`,
    },
    {
      id: "deposit-reminder",
      title: "Polite Retainer Follow-Up",
      subtitle: "Send 48 hours later without sounding pushy",
      isPro: true,
      body: `Hi ${client}! Just checking in on your quote for ${recipe.name}${datePart}. My calendar is filling up fast for that week and I'd love to save a spot for you! Just send over the ${formatCurrency(costs.depositAmount)} retainer whenever you're ready to lock it in — no pressure at all if your plans changed 💛`,
    },
    {
      id: "price-objection",
      title: 'Response to "That\'s More Than the Grocery Store"',
      subtitle: "Confident, warm, and keeps your boundaries intact",
      isPro: true,
      body: `Totally understand sticking to a budget! Everything from ${bakery} is baked completely from scratch to order with real butter and custom hand-decorating (about ${costs.totalHours.toFixed(1)} hours of dedicated studio time for this design). If you'd like to bring the total closer to your target budget, we can simplify the design or adjust the size — happy to quote a simpler option if you'd like!`,
    },
  ];
}
