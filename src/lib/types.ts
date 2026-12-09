export type UnitType =
  | "g"
  | "oz"
  | "lb"
  | "ml"
  | "tsp"
  | "tbsp"
  | "cup"
  | "fl_oz"
  | "stick"
  | "each"
  | "dozen";

export type IngredientCategory =
  | "Flour & Dry"
  | "Dairy & Eggs"
  | "Sugars & Chocolate"
  | "Flavorings & Fillings"
  | "Decor & Extras";

export interface PantryTemplate {
  id: string;
  name: string;
  category: IngredientCategory;
  packagePrice: number;
  packageQty: number;
  packageUnit: UnitType;
  defaultRecipeQty: number;
  defaultRecipeUnit: UnitType;
  /** Grams per 1 US cup (236.588 ml), enables weight <-> volume conversion */
  densityGramsPerCup?: number;
}

export interface IngredientLine {
  id: string;
  name: string;
  packagePrice: number;
  packageQty: number;
  packageUnit: UnitType;
  usedQty: number;
  usedUnit: UnitType;
  densityGramsPerCup?: number;
}

export interface PackagingLine {
  id: string;
  name: string;
  packagePrice: number;
  packageQty: number;
  usedQty: number;
}

export type PresetSlug = "cake" | "cookies" | "cupcakes" | "sourdough";

export interface Recipe {
  id: string;
  name: string;
  category: PresetSlug;
  yieldCount: number;
  yieldLabel: string; // e.g., "servings", "cookies", "cupcakes", "loaves"
  ingredients: IngredientLine[];
  packaging: PackagingLine[];
  prepHours: number;
  bakingHours: number;
  decoratingHours: number;
  hourlyRate: number;
  overheadPct: number;
  targetMarginPct: number;
  customSellingPrice: number | null;
  deliveryOrRushFee: number;
  depositPct: number;
  updatedAt: string;
}

export interface BrandSettings {
  bakeryName: string;
  ownerName: string;
  instagramHandle: string;
  email: string;
  phone: string;
  cityState: string;
  brandColor: string;
  logoDataUrl: string | null;
  cottageFoodNotice: string;
  cancellationPolicy: string;
}

export interface QuoteDetails {
  quoteNumber: string;
  clientName: string;
  clientEmail: string;
  eventDate: string;
  fulfillment: "Local Pickup" | "Local Delivery";
  orderNotes: string;
  validDays: number;
  showItemizedSummary: boolean;
}

export interface IngredientLineCost {
  id: string;
  cost: number;
  unitWarning: string | null;
}

export interface CostBreakdown {
  ingredientCosts: Record<string, IngredientLineCost>;
  packagingCosts: Record<string, number>;
  totalIngredients: number;
  totalPackaging: number;
  totalHours: number;
  totalLabor: number;
  subtotalDirect: number;
  overheadCost: number;
  totalBaseCost: number;
  suggestedPrice: number;
  activePrice: number; // customSellingPrice if set, else suggestedPrice
  deliveryOrRushFee: number;
  grandTotal: number;
  netProfit: number;
  actualMarginPct: number;
  markupPct: number;
  pricePerUnit: number;
  costPerUnit: number;
  effectiveHourlyWage: number;
  depositAmount: number;
  balanceDue: number;
  warning: {
    level: "danger" | "caution" | "healthy";
    title: string;
    message: string;
  };
}

export interface ProLicenseState {
  active: boolean;
  licenseKey: string | null;
  activatedAt: string | null;
  customerEmail?: string | null;
  provider?: string | null;
}
