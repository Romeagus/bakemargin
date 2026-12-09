import type { BrandSettings, ProLicenseState, QuoteDetails, Recipe } from "./types";

const KEYS = {
  recipes: "bakemargin_saved_recipes_v1",
  brand: "bakemargin_brand_v1",
  license: "bakemargin_pro_license_v1",
  quoteCounter: "bakemargin_quote_counter_v1",
} as const;

export const FREE_RECIPE_LIMIT = 2;

export const DEFAULT_BRAND_SETTINGS: BrandSettings = {
  bakeryName: "Sweet Crumb Home Bakery",
  ownerName: "",
  instagramHandle: "@sweetcrumb.bakes",
  email: "orders@sweetcrumb.example",
  phone: "",
  cityState: "Austin, TX",
  brandColor: "#111110",
  logoDataUrl: null,
  cottageFoodNotice:
    "Made in a home kitchen that is not subject to state inspection. Contains or may come in contact with wheat, eggs, milk, soy, and tree nuts.",
  cancellationPolicy:
    "A 50% non-refundable retainer locks your date on the calendar. Remaining balance is due 48 hours prior to pickup/delivery.",
};

export function createDefaultQuoteDetails(): QuoteDetails {
  const nextWeek = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  const isoDate = nextWeek.toISOString().split("T")[0];
  return {
    quoteNumber: `BM-${new Date().getFullYear()}-101`,
    clientName: "",
    clientEmail: "",
    eventDate: isoDate,
    fulfillment: "Local Pickup",
    orderNotes: "Custom buttercream finish & flavor as discussed. Final color palette confirmed 7 days before pickup.",
    validDays: 7,
    showItemizedSummary: true,
  };
}

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function loadSavedRecipes(): Recipe[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(KEYS.recipes);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedRecipes(recipes: Recipe[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(KEYS.recipes, JSON.stringify(recipes));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadBrandSettings(): BrandSettings {
  if (!isBrowser()) return DEFAULT_BRAND_SETTINGS;
  try {
    const raw = window.localStorage.getItem(KEYS.brand);
    if (!raw) return DEFAULT_BRAND_SETTINGS;
    return { ...DEFAULT_BRAND_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_BRAND_SETTINGS;
  }
}

export function persistBrandSettings(brand: BrandSettings): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(KEYS.brand, JSON.stringify(brand));
  } catch {
    // Ignore quota errors (e.g. oversized logo)
  }
}

export function loadProLicense(): ProLicenseState {
  if (!isBrowser()) {
    return { active: false, licenseKey: null, activatedAt: null };
  }
  try {
    const raw = window.localStorage.getItem(KEYS.license);
    if (!raw) return { active: false, licenseKey: null, activatedAt: null };
    const parsed = JSON.parse(raw) as ProLicenseState;
    return {
      active: Boolean(parsed.active && parsed.licenseKey),
      licenseKey: parsed.licenseKey ?? null,
      activatedAt: parsed.activatedAt ?? null,
      customerEmail: parsed.customerEmail ?? null,
      provider: parsed.provider ?? null,
    };
  } catch {
    return { active: false, licenseKey: null, activatedAt: null };
  }
}

export function persistProLicense(state: ProLicenseState): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(KEYS.license, JSON.stringify(state));
  } catch {
    // Ignore
  }
}

export function getNextQuoteNumber(): string {
  const year = new Date().getFullYear();
  if (!isBrowser()) return `BM-${year}-101`;
  try {
    const raw = window.localStorage.getItem(KEYS.quoteCounter);
    const next = raw ? Math.max(101, Number(raw) + 1) : 101;
    window.localStorage.setItem(KEYS.quoteCounter, String(next));
    return `BM-${year}-${next}`;
  } catch {
    return `BM-${year}-101`;
  }
}
