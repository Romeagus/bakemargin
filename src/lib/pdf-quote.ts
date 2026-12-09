import { jsPDF } from "jspdf";
import type { BrandSettings, CostBreakdown, QuoteDetails, Recipe } from "./types";
import { formatCurrency } from "./units";

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): Rgb {
  const clean = hex.replace("#", "").trim();
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }
  return { r: 196, g: 93, b: 53 }; // Default terracotta
}

function formatReadableDate(iso: string): string {
  if (!iso) return "TBD";
  const d = new Date(iso.includes("T") ? iso : `${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getSiteDomain(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || "https://bakemargin.vercel.app";
  return raw.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

export interface GeneratePdfParams {
  recipe: Recipe;
  costs: CostBreakdown;
  brand: BrandSettings;
  quote: QuoteDetails;
  isPro: boolean;
}

/**
 * Generates a crisp, US-Letter vector PDF client quote entirely in the browser.
 * Free tier includes a subtle clickable BakeMargin attribution footer;
 * Pro tier removes branding and supports custom bakery logo & brand color.
 */
export function downloadClientQuotePdf({
  recipe,
  costs,
  brand,
  quote,
  isPro,
}: GeneratePdfParams): string {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "letter", // 612 x 792 pt (standard US Letter)
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const contentWidth = pageWidth - margin * 2;

  const accent = isPro ? hexToRgb(brand.brandColor || "#111110") : { r: 17, g: 17, b: 16 };
  const ink = { r: 17, g: 17, b: 16 };
  const muted = { r: 106, g: 105, b: 100 };
  const border = { r: 230, g: 228, b: 223 };
  const cream = { r: 248, g: 248, b: 247 };

  // Top accent bar
  doc.setFillColor(accent.r, accent.g, accent.b);
  doc.rect(0, 0, pageWidth, 8, "F");

  let y = 44;

  // Optional Pro Logo
  let headerLeftX = margin;
  if (isPro && brand.logoDataUrl) {
    try {
      const format = brand.logoDataUrl.startsWith("data:image/png") ? "PNG" : "JPEG";
      doc.addImage(brand.logoDataUrl, format, margin, y - 6, 48, 48, undefined, "FAST");
      headerLeftX = margin + 60;
    } catch {
      // Fallback cleanly if image data URL cannot be embedded
    }
  }

  // Bakery Header (Left)
  doc.setFont("times", "bold");
  doc.setFontSize(22);
  doc.setTextColor(ink.r, ink.g, ink.b);
  const bakeryTitle = brand.bakeryName.trim() || "Home Bakery Studio";
  doc.text(bakeryTitle, headerLeftX, y + 10);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(muted.r, muted.g, muted.b);

  const contactBits: string[] = [];
  if (brand.cityState.trim()) contactBits.push(brand.cityState.trim());
  if (brand.instagramHandle.trim()) contactBits.push(brand.instagramHandle.trim());
  if (brand.email.trim()) contactBits.push(brand.email.trim());
  if (brand.phone.trim()) contactBits.push(brand.phone.trim());

  const contactLine1 = contactBits.slice(0, 2).join("  ·  ");
  const contactLine2 = contactBits.slice(2).join("  ·  ");
  if (contactLine1) doc.text(contactLine1, headerLeftX, y + 26);
  if (contactLine2) doc.text(contactLine2, headerLeftX, y + 39);

  // Quote Badge & Metadata (Right)
  const rightX = pageWidth - margin;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(accent.r, accent.g, accent.b);
  doc.text("CUSTOM ORDER QUOTE", rightX, y + 4, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(ink.r, ink.g, ink.b);
  const todayStr = formatReadableDate(new Date().toISOString());
  const validUntil = new Date(Date.now() + (quote.validDays || 7) * 86400000).toISOString();
  doc.text(`Quote #: ${quote.quoteNumber || "BM-101"}`, rightX, y + 20, { align: "right" });
  doc.setTextColor(muted.r, muted.g, muted.b);
  doc.text(`Issued: ${todayStr}`, rightX, y + 33, { align: "right" });
  doc.text(`Valid Until: ${formatReadableDate(validUntil)}`, rightX, y + 46, { align: "right" });

  y += 66;

  // Divider
  doc.setDrawColor(border.r, border.g, border.b);
  doc.setLineWidth(1);
  doc.line(margin, y, pageWidth - margin, y);
  y += 22;

  // Client & Event Info Card
  doc.setFillColor(cream.r, cream.g, cream.b);
  doc.setDrawColor(border.r, border.g, border.b);
  doc.roundedRect(margin, y, contentWidth, 68, 6, 6, "FD");

  const colMid = margin + contentWidth * 0.54;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(muted.r, muted.g, muted.b);
  doc.text("PREPARED FOR", margin + 16, y + 20);
  doc.text("EVENT & FULFILLMENT", colMid, y + 20);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(ink.r, ink.g, ink.b);
  doc.text(quote.clientName.trim() || "Valued Client", margin + 16, y + 38);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(muted.r, muted.g, muted.b);
  doc.text(quote.clientEmail.trim() || "Custom Order Inquiry", margin + 16, y + 53);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(ink.r, ink.g, ink.b);
  doc.text(`Date: ${formatReadableDate(quote.eventDate)}`, colMid, y + 38);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(muted.r, muted.g, muted.b);
  doc.text(`Method: ${quote.fulfillment}`, colMid, y + 53);

  y += 92;

  // Order Breakdown Table Header
  doc.setFillColor(ink.r, ink.g, ink.b);
  doc.roundedRect(margin, y, contentWidth, 26, 4, 4, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text("ORDER DESCRIPTION", margin + 14, y + 16);
  doc.text("QTY / YIELD", margin + contentWidth * 0.64, y + 16, { align: "right" });
  doc.text("AMOUNT", rightX - 14, y + 16, { align: "right" });

  y += 26;

  // Row 1: Main baked item
  const itemRowHeight = quote.orderNotes.trim() ? 64 : 44;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(border.r, border.g, border.b);
  doc.rect(margin, y, contentWidth, itemRowHeight, "S");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(ink.r, ink.g, ink.b);
  doc.text(recipe.name.trim() || "Custom Baked Order", margin + 14, y + 20);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(muted.r, muted.g, muted.b);
  doc.text(
    `${recipe.yieldCount} ${recipe.yieldLabel} (${formatCurrency(costs.pricePerUnit)} / ${recipe.yieldLabel.replace(/s$/, "")})`,
    margin + contentWidth * 0.64,
    y + 20,
    { align: "right" }
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(ink.r, ink.g, ink.b);
  doc.text(formatCurrency(costs.activePrice), rightX - 14, y + 20, { align: "right" });

  if (quote.orderNotes.trim()) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.8);
    doc.setTextColor(muted.r, muted.g, muted.b);
    const wrappedNotes = doc.splitTextToSize(quote.orderNotes.trim(), contentWidth * 0.56);
    doc.text(wrappedNotes.slice(0, 2), margin + 14, y + 36);
  }

  y += itemRowHeight;

  // Optional Row 2: Packaging & Presentation included note
  if (quote.showItemizedSummary) {
    doc.setDrawColor(border.r, border.g, border.b);
    doc.rect(margin, y, contentWidth, 30, "S");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(muted.r, muted.g, muted.b);
    doc.text("Bakery Box, Cake Board / Packaging & Custom Presentation", margin + 14, y + 19);
    doc.text("Included", rightX - 14, y + 19, { align: "right" });
    y += 30;
  }

  // Optional Row 3: Delivery or Rush Fee
  if (costs.deliveryOrRushFee > 0) {
    doc.setDrawColor(border.r, border.g, border.b);
    doc.rect(margin, y, contentWidth, 32, "S");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(ink.r, ink.g, ink.b);
    doc.text(`${quote.fulfillment} / Rush Handling Fee`, margin + 14, y + 20);
    doc.setFont("helvetica", "bold");
    doc.text(formatCurrency(costs.deliveryOrRushFee), rightX - 14, y + 20, { align: "right" });
    y += 32;
  }

  y += 22;

  // Totals & Payment Schedule Box (Right-aligned summary + Retainer callout)
  const summaryWidth = 248;
  const summaryX = rightX - summaryWidth;

  // Left side: Payment instructions / next step
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(ink.r, ink.g, ink.b);
  doc.text("HOW TO RESERVE YOUR DATE", margin, y + 12);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(muted.r, muted.g, muted.b);
  const reserveText = doc.splitTextToSize(
    `Reply to confirm this quote and submit the ${recipe.depositPct}% retainer (${formatCurrency(costs.depositAmount)}) to lock your event date on our baking calendar.`,
    contentWidth - summaryWidth - 24
  );
  doc.text(reserveText, margin, y + 28);

  // Right side: Totals Card
  doc.setFillColor(cream.r, cream.g, cream.b);
  doc.setDrawColor(border.r, border.g, border.b);
  doc.roundedRect(summaryX, y - 4, summaryWidth, 108, 6, 6, "FD");

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(muted.r, muted.g, muted.b);
  doc.text("Order Subtotal", summaryX + 14, y + 16);
  doc.setTextColor(ink.r, ink.g, ink.b);
  doc.text(formatCurrency(costs.activePrice), rightX - 14, y + 16, { align: "right" });

  if (costs.deliveryOrRushFee > 0) {
    doc.setTextColor(muted.r, muted.g, muted.b);
    doc.text("Delivery / Rush Fee", summaryX + 14, y + 32);
    doc.setTextColor(ink.r, ink.g, ink.b);
    doc.text(formatCurrency(costs.deliveryOrRushFee), rightX - 14, y + 32, { align: "right" });
  }

  doc.setDrawColor(border.r, border.g, border.b);
  doc.line(summaryX + 14, y + 42, rightX - 14, y + 42);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(ink.r, ink.g, ink.b);
  doc.text("Estimated Total", summaryX + 14, y + 60);
  doc.text(formatCurrency(costs.grandTotal), rightX - 14, y + 60, { align: "right" });

  // Highlighted Retainer Row
  doc.setFillColor(accent.r, accent.g, accent.b);
  doc.roundedRect(summaryX + 10, y + 69, summaryWidth - 20, 26, 4, 4, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text(`${recipe.depositPct}% Retainer Due Now`, summaryX + 18, y + 85);
  doc.text(formatCurrency(costs.depositAmount), rightX - 18, y + 85, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(muted.r, muted.g, muted.b);
  doc.text(
    `Remaining balance due prior to ${quote.fulfillment.toLowerCase()}: ${formatCurrency(costs.balanceDue)}`,
    rightX,
    y + 118,
    { align: "right" }
  );

  // Policies & Cottage Food Notice near bottom
  let footerY = pageHeight - 148;
  if (footerY < y + 140) footerY = y + 140;

  doc.setDrawColor(border.r, border.g, border.b);
  doc.line(margin, footerY, pageWidth - margin, footerY);
  footerY += 16;

  if (brand.cancellationPolicy.trim()) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(ink.r, ink.g, ink.b);
    doc.text("POLICIES & TERMS", margin, footerY);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(muted.r, muted.g, muted.b);
    const policyLines = doc.splitTextToSize(brand.cancellationPolicy.trim(), contentWidth);
    doc.text(policyLines.slice(0, 2), margin, footerY + 12);
    footerY += 36;
  }

  if (brand.cottageFoodNotice.trim()) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(ink.r, ink.g, ink.b);
    doc.text("ALLERGEN & COTTAGE FOOD NOTICE", margin, footerY);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(muted.r, muted.g, muted.b);
    const allergenLines = doc.splitTextToSize(brand.cottageFoodNotice.trim(), contentWidth);
    doc.text(allergenLines.slice(0, 2), margin, footerY + 12);
  }

  // Viral Watermark on Free Plan ONLY
  if (!isPro) {
    const domain = getSiteDomain();
    const watermarkY = pageHeight - 28;
    doc.setFillColor(243, 236, 226);
    doc.roundedRect(margin, watermarkY - 12, contentWidth, 20, 4, 4, "F");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    doc.setTextColor(muted.r, muted.g, muted.b);
    const watermarkText = `Quote created with BakeMargin - Free Bakery Pricing & Quote Calculator · ${domain}`;
    const textWidth = doc.getTextWidth(watermarkText);
    const centeredX = Math.max(margin + 8, (pageWidth - textWidth) / 2);
    doc.textWithLink(watermarkText, centeredX, watermarkY + 1, {
      url: `https://${domain}`,
    });
  }

  const slug = (recipe.name || "bakery-quote")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  const filename = `${quote.quoteNumber || "quote"}-${slug}.pdf`;
  doc.save(filename);
  return filename;
}
