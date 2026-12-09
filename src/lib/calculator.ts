import type { CostBreakdown, IngredientLineCost, Recipe } from "./types";
import { convertBakingUnit, formatCurrency } from "./units";

export function calculateRecipeCosts(recipe: Recipe): CostBreakdown {
  const ingredientCosts: Record<string, IngredientLineCost> = {};
  let totalIngredients = 0;

  for (const item of recipe.ingredients) {
    const pkgPrice = Math.max(0, Number(item.packagePrice) || 0);
    const pkgQty = Math.max(0, Number(item.packageQty) || 0);
    const usedQty = Math.max(0, Number(item.usedQty) || 0);

    if (pkgQty <= 0 || pkgPrice <= 0 || usedQty <= 0) {
      ingredientCosts[item.id] = { id: item.id, cost: 0, unitWarning: null };
      continue;
    }

    const converted = convertBakingUnit(
      usedQty,
      item.usedUnit,
      item.packageUnit,
      item.densityGramsPerCup
    );

    if (converted.value === null) {
      ingredientCosts[item.id] = {
        id: item.id,
        cost: 0,
        unitWarning: converted.warning,
      };
      continue;
    }

    const lineCost = (converted.value / pkgQty) * pkgPrice;
    totalIngredients += lineCost;
    ingredientCosts[item.id] = {
      id: item.id,
      cost: lineCost,
      unitWarning: converted.warning,
    };
  }

  const packagingCosts: Record<string, number> = {};
  let totalPackaging = 0;

  for (const pkg of recipe.packaging) {
    const pkgPrice = Math.max(0, Number(pkg.packagePrice) || 0);
    const pkgQty = Math.max(0, Number(pkg.packageQty) || 0);
    const usedQty = Math.max(0, Number(pkg.usedQty) || 0);
    const lineCost = pkgQty > 0 ? (usedQty / pkgQty) * pkgPrice : 0;
    packagingCosts[pkg.id] = lineCost;
    totalPackaging += lineCost;
  }

  const totalHours =
    Math.max(0, Number(recipe.prepHours) || 0) +
    Math.max(0, Number(recipe.bakingHours) || 0) +
    Math.max(0, Number(recipe.decoratingHours) || 0);

  const hourlyRate = Math.max(0, Number(recipe.hourlyRate) || 0);
  const totalLabor = totalHours * hourlyRate;

  const subtotalDirect = totalIngredients + totalPackaging + totalLabor;
  const overheadPct = Math.max(0, Math.min(100, Number(recipe.overheadPct) || 0));
  const overheadCost = subtotalDirect * (overheadPct / 100);

  const totalBaseCost = subtotalDirect + overheadCost;

  // True gross profit margin: Price = BaseCost / (1 - Margin)
  const clampedMargin = Math.max(0, Math.min(85, Number(recipe.targetMarginPct) || 0));
  const suggestedPrice =
    clampedMargin >= 99 ? totalBaseCost : totalBaseCost / (1 - clampedMargin / 100);

  const activePrice =
    recipe.customSellingPrice !== null && Number.isFinite(recipe.customSellingPrice) && recipe.customSellingPrice > 0
      ? recipe.customSellingPrice
      : suggestedPrice;

  const deliveryOrRushFee = Math.max(0, Number(recipe.deliveryOrRushFee) || 0);
  const grandTotal = activePrice + deliveryOrRushFee;

  // Net business profit above ingredients, packaging, labor, and overhead
  const netProfit = activePrice - totalBaseCost;
  const actualMarginPct = activePrice > 0 ? (netProfit / activePrice) * 100 : 0;
  const markupPct = totalBaseCost > 0 ? (netProfit / totalBaseCost) * 100 : 0;

  const safeYield = Math.max(1, Number(recipe.yieldCount) || 1);
  const pricePerUnit = activePrice / safeYield;
  const costPerUnit = totalBaseCost / safeYield;

  // Effective hourly take-home: (Selling Price - Non-Labor Costs) / Total Hours
  const nonLaborCosts = totalIngredients + totalPackaging + overheadCost;
  const effectiveHourlyWage =
    totalHours > 0 ? (activePrice - nonLaborCosts) / totalHours : 0;

  const depositPct = Math.max(0, Math.min(100, Number(recipe.depositPct) || 50));
  const depositAmount = grandTotal * (depositPct / 100);
  const balanceDue = grandTotal - depositAmount;

  let warning: CostBreakdown["warning"];
  if (netProfit < 0) {
    warning = {
      level: "danger",
      title: "You are losing money on this order",
      message: `After ingredients, packaging, overhead, and your ${formatCurrency(hourlyRate)}/hr labor, you're short ${formatCurrency(Math.abs(netProfit))}. Your real pay is only ${formatCurrency(Math.max(0, effectiveHourlyWage))}/hr.`,
    };
  } else if (actualMarginPct < 20 || (totalHours > 0 && effectiveHourlyWage < hourlyRate)) {
    warning = {
      level: "caution",
      title: "Tight margin — easy to burn out",
      message: `At ${formatCurrency(activePrice)}, your business margin is ${actualMarginPct.toFixed(0)}% (effective pay: ${formatCurrency(effectiveHourlyWage)}/hr). Most profitable US home bakeries aim for 30%–40% profit on top of labor.`,
    };
  } else {
    warning = {
      level: "healthy",
      title: "Healthy bakery margin",
      message: `Covers all costs + pays you ${formatCurrency(hourlyRate)}/hr + leaves ${formatCurrency(netProfit)} pure business profit (${formatCurrency(effectiveHourlyWage)}/hr total take-home).`,
    };
  }

  return {
    ingredientCosts,
    packagingCosts,
    totalIngredients,
    totalPackaging,
    totalHours,
    totalLabor,
    subtotalDirect,
    overheadCost,
    totalBaseCost,
    suggestedPrice,
    activePrice,
    deliveryOrRushFee,
    grandTotal,
    netProfit,
    actualMarginPct,
    markupPct,
    pricePerUnit,
    costPerUnit,
    effectiveHourlyWage,
    depositAmount,
    balanceDue,
    warning,
  };
}

/**
 * Scales a recipe's yield, ingredients, packaging, and decorating/prep time proportionally.
 */
export function scaleRecipeByFactor(recipe: Recipe, factor: number): Recipe {
  if (!Number.isFinite(factor) || factor <= 0) return recipe;
  const round2 = (n: number) => Math.round(n * 100) / 100;

  // Time scales sub-linearly (baking 2x batch doesn't take 2x prep/bake)
  const timeFactor = Math.max(0.5, 1 + (factor - 1) * 0.65);

  return {
    ...recipe,
    yieldCount: Math.max(1, Math.round(recipe.yieldCount * factor)),
    ingredients: recipe.ingredients.map((item) => ({
      ...item,
      usedQty: round2(item.usedQty * factor),
    })),
    packaging: recipe.packaging.map((pkg) => ({
      ...pkg,
      usedQty: Math.max(1, Math.ceil(pkg.usedQty * factor)),
    })),
    prepHours: round2(recipe.prepHours * timeFactor),
    bakingHours: round2(recipe.bakingHours * Math.max(0.75, 1 + (factor - 1) * 0.4)),
    decoratingHours: round2(recipe.decoratingHours * timeFactor),
    customSellingPrice: null,
    updatedAt: new Date().toISOString(),
  };
}

export const CAKE_PAN_MULTIPLIERS = [
  { label: '6" → 8" round', factor: 1.78, hint: "1.78× batter & frosting" },
  { label: '8" → 10" round', factor: 1.56, hint: "1.56× batter & frosting" },
  { label: '8" → 6" round', factor: 0.56, hint: "0.56× smaller tier" },
  { label: "Double Batch (2×)", factor: 2, hint: "2× yield & ingredients" },
  { label: "Half Batch (0.5×)", factor: 0.5, hint: "0.5× yield & ingredients" },
];
