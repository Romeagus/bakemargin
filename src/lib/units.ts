import type { UnitType } from "./types";

export interface UnitMeta {
  value: UnitType;
  label: string;
  shortLabel: string;
  dimension: "weight" | "volume" | "count";
  /** Conversion factor to base unit: grams (weight), ml (volume), or count (1) */
  toBase: number;
}

export const UNITS: Record<UnitType, UnitMeta> = {
  lb: { value: "lb", label: "Pound (lb)", shortLabel: "lb", dimension: "weight", toBase: 453.592 },
  oz: { value: "oz", label: "Ounce (oz)", shortLabel: "oz", dimension: "weight", toBase: 28.3495 },
  g: { value: "g", label: "Gram (g)", shortLabel: "g", dimension: "weight", toBase: 1 },
  stick: { value: "stick", label: "Stick (butter)", shortLabel: "stick", dimension: "weight", toBase: 113.398 },
  cup: { value: "cup", label: "US Cup", shortLabel: "cup", dimension: "volume", toBase: 236.588 },
  tbsp: { value: "tbsp", label: "Tablespoon (tbsp)", shortLabel: "tbsp", dimension: "volume", toBase: 14.7868 },
  tsp: { value: "tsp", label: "Teaspoon (tsp)", shortLabel: "tsp", dimension: "volume", toBase: 4.92892 },
  fl_oz: { value: "fl_oz", label: "Fluid Ounce (fl oz)", shortLabel: "fl oz", dimension: "volume", toBase: 29.5735 },
  ml: { value: "ml", label: "Milliliter (ml)", shortLabel: "ml", dimension: "volume", toBase: 1 },
  each: { value: "each", label: "Each / Piece", shortLabel: "ea", dimension: "count", toBase: 1 },
  dozen: { value: "dozen", label: "Dozen (12)", shortLabel: "doz", dimension: "count", toBase: 12 },
};

export const UNIT_OPTIONS: UnitMeta[] = Object.values(UNITS);

const ML_PER_US_CUP = 236.588;
const DEFAULT_WATER_DENSITY_G_PER_CUP = 236.588;

export interface ConversionResult {
  value: number | null;
  warning: string | null;
}

/**
 * Converts a quantity from one baking unit to another.
 * Supports weight <-> volume conversion via ingredient density (grams per US cup).
 */
export function convertBakingUnit(
  qty: number,
  fromUnit: UnitType,
  toUnit: UnitType,
  densityGramsPerCup?: number
): ConversionResult {
  if (!Number.isFinite(qty) || qty < 0) {
    return { value: 0, warning: null };
  }
  if (fromUnit === toUnit) {
    return { value: qty, warning: null };
  }

  const from = UNITS[fromUnit];
  const to = UNITS[toUnit];

  if (from.dimension === to.dimension) {
    const inBase = qty * from.toBase;
    return { value: inBase / to.toBase, warning: null };
  }

  // Weight <-> Volume conversion using ingredient density (defaults to water if unspecified)
  if (
    (from.dimension === "weight" && to.dimension === "volume") ||
    (from.dimension === "volume" && to.dimension === "weight")
  ) {
    const density =
      densityGramsPerCup && densityGramsPerCup > 0
        ? densityGramsPerCup
        : DEFAULT_WATER_DENSITY_G_PER_CUP;
    const gramsPerMl = density / ML_PER_US_CUP;

    if (from.dimension === "weight" && to.dimension === "volume") {
      const grams = qty * from.toBase;
      const ml = grams / gramsPerMl;
      return {
        value: ml / to.toBase,
        warning: densityGramsPerCup ? null : "Estimated density (using water)",
      };
    }

    const ml = qty * from.toBase;
    const grams = ml * gramsPerMl;
    return {
      value: grams / to.toBase,
      warning: densityGramsPerCup ? null : "Estimated density (using water)",
    };
  }

  return {
    value: null,
    warning: `Can't convert ${from.shortLabel} to ${to.shortLabel} - match units`,
  };
}

export function formatCurrency(amount: number): string {
  if (!Number.isFinite(amount)) return "$0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Formats signed profit/loss cleanly: "+$66.32", "-$48.18", or "$0.00" (never "+-$48.18").
 */
export function formatSignedCurrency(amount: number): string {
  if (!Number.isFinite(amount) || Math.abs(amount) < 0.005) return "$0.00";
  const absFormatted = formatCurrency(Math.abs(amount));
  return amount < 0 ? `-${absFormatted}` : `+${absFormatted}`;
}

export function formatNumber(n: number, maxDecimals = 2): string {
  if (!Number.isFinite(n)) return "0";
  return Number(n.toFixed(maxDecimals)).toString();
}
