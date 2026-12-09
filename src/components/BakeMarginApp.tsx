"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  Copy,
  Download,
  FileText,
  ImagePlus,
  Lock,
  MessageSquare,
  Plus,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import {
  CAKE_PAN_MULTIPLIERS,
  calculateRecipeCosts,
  scaleRecipeByFactor,
} from "@/lib/calculator";
import { buildDmScripts } from "@/lib/dm-templates";
import {
  COMMON_PACKAGING_TEMPLATES,
  US_PANTRY_DB,
} from "@/lib/ingredients-db";
import { downloadClientQuotePdf } from "@/lib/pdf-quote";
import { clonePreset, PRESET_META } from "@/lib/presets";
import {
  createDefaultQuoteDetails,
  DEFAULT_BRAND_SETTINGS,
  FREE_RECIPE_LIMIT,
  getNextQuoteNumber,
  loadBrandSettings,
  loadProLicense,
  loadSavedRecipes,
  persistBrandSettings,
  persistProLicense,
  persistSavedRecipes,
} from "@/lib/storage";
import type {
  BrandSettings,
  IngredientLine,
  PantryTemplate,
  PresetSlug,
  ProLicenseState,
  QuoteDetails,
  Recipe,
  UnitType,
} from "@/lib/types";
import {
  formatCurrency,
  formatSignedCurrency,
  UNIT_OPTIONS,
} from "@/lib/units";
import { SavedRecipesDrawer } from "./SavedRecipesDrawer";
import { UpgradeModal } from "./UpgradeModal";

interface BakeMarginAppProps {
  initialPreset: PresetSlug;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
}

type WorkbenchTab = "costing" | "quote" | "scripts";
type PricingViewMode = "suggested" | "check";

const BRAND_SWATCHES = [
  { name: "Obsidian", hex: "#111110" },
  { name: "Espresso", hex: "#3D2B24" },
  { name: "Terracotta", hex: "#C45D35" },
  { name: "Rose", hex: "#BE4B66" },
  { name: "Forest", hex: "#059669" },
  { name: "Indigo", hex: "#3730A3" },
];

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function formatShortDate(iso: string): string {
  if (!iso) return "TBD";
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function MarginRingGauge({
  marginPct,
  isLoss,
  isTight,
}: {
  marginPct: number;
  isLoss: boolean;
  isTight: boolean;
}) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const clampedPct = isLoss
    ? Math.min(100, Math.max(12, Math.abs(marginPct)))
    : Math.min(100, Math.max(0, marginPct));
  const strokeDashoffset = circumference - (clampedPct / 100) * circumference;

  const strokeColor = isLoss ? "#F87171" : isTight ? "#FBBF24" : "#34D399";
  const displayPct = Math.max(-99, Math.min(99, Math.round(marginPct)));

  return (
    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
      <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="5"
        />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: "stroke-dashoffset 320ms ease, stroke 220ms ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span
          className="font-mono-num text-xs font-bold"
          style={{ color: strokeColor }}
        >
          {displayPct > 0 ? `+${displayPct}%` : `${displayPct}%`}
        </span>
        <span className="mt-0.5 text-[8px] font-medium uppercase tracking-wider text-white/55">
          {isLoss ? "loss" : "margin"}
        </span>
      </div>
    </div>
  );
}

export function BakeMarginApp({
  initialPreset,
  heroEyebrow,
  heroTitle,
  heroSubtitle,
}: BakeMarginAppProps) {
  const [recipe, setRecipe] = useState<Recipe>(() => clonePreset(initialPreset));
  const [savedRecipes, setSavedRecipes] = useState<Recipe[]>([]);
  const [brand, setBrand] = useState<BrandSettings>(DEFAULT_BRAND_SETTINGS);
  const [quote, setQuote] = useState<QuoteDetails>(() => {
    const base = createDefaultQuoteDetails();
    const meta = PRESET_META.find((p) => p.slug === initialPreset);
    return meta ? { ...base, orderNotes: meta.defaultQuoteNote } : base;
  });
  const [license, setLicense] = useState<ProLicenseState>({
    active: false,
    licenseKey: null,
    activatedAt: null,
  });

  const [activeTab, setActiveTab] = useState<WorkbenchTab>("costing");
  const [pricingMode, setPricingMode] = useState<PricingViewMode>("suggested");
  const [customPriceDraft, setCustomPriceDraft] = useState<string>("");
  const [pantryQuery, setPantryQuery] = useState("");
  const [pantryOpen, setPantryOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const customPriceInputRef = useRef<HTMLInputElement>(null);
  const terminalRef = useRef<HTMLElement>(null);
  const workbenchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSavedRecipes(loadSavedRecipes());
    setBrand(loadBrandSettings());
    setLicense(loadProLicense());
  }, []);

  useEffect(() => {
    persistBrandSettings(brand);
  }, [brand]);

  const costs = useMemo(() => calculateRecipeCosts(recipe), [recipe]);
  const dmScripts = useMemo(
    () => buildDmScripts(recipe, costs, brand, quote),
    [recipe, costs, brand, quote]
  );

  const activePresetMeta = useMemo(
    () => PRESET_META.find((p) => p.slug === recipe.category) ?? PRESET_META[0],
    [recipe.category]
  );

  const filteredPantry = useMemo(() => {
    const q = pantryQuery.trim().toLowerCase();
    if (!q) return US_PANTRY_DB;
    return US_PANTRY_DB.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [pantryQuery]);

  const quickTestPrices = useMemo(() => {
    const base = costs.totalBaseCost;
    const round5 = (n: number) => Math.max(10, Math.round(n / 5) * 5);
    const low = round5(base * 0.62);
    const mid = round5(base * 0.92);
    const fair = round5(costs.suggestedPrice);
    return Array.from(new Set([low, mid, fair]));
  }, [costs.totalBaseCost, costs.suggestedPrice]);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }

  function requestProUpgrade(reason: string) {
    setUpgradeReason(reason);
    setUpgradeOpen(true);
  }

  function applyCustomPrice(raw: string) {
    setCustomPriceDraft(raw);
    const parsed = Number(raw);
    if (raw.trim() !== "" && Number.isFinite(parsed) && parsed > 0) {
      setPricingMode("check");
      setRecipe((prev) => ({ ...prev, customSellingPrice: parsed }));
    } else {
      setRecipe((prev) => ({ ...prev, customSellingPrice: null }));
    }
  }

  function switchToSuggestedMode() {
    setPricingMode("suggested");
    setCustomPriceDraft("");
    setRecipe((prev) => ({ ...prev, customSellingPrice: null }));
  }

  function switchToCheckMode(prefillAmount?: number, scrollIntoView = false) {
    setPricingMode("check");
    if (prefillAmount !== undefined) {
      applyCustomPrice(String(prefillAmount));
    } else if (!customPriceDraft) {
      const sample = Math.max(15, Math.round((costs.totalBaseCost * 0.62) / 5) * 5);
      applyCustomPrice(String(sample));
    }
    if (scrollIntoView) {
      terminalRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    window.setTimeout(() => customPriceInputRef.current?.focus(), 60);
  }

  function handleLoadPreset(slug: PresetSlug) {
    setRecipe(clonePreset(slug));
    setPricingMode("suggested");
    setCustomPriceDraft("");
    const meta = PRESET_META.find((p) => p.slug === slug);
    if (meta) {
      setQuote((prev) => ({ ...prev, orderNotes: meta.defaultQuoteNote }));
    }
    showToast(`Loaded ${meta?.shortLabel ?? slug} preset`);
  }

  function updateIngredient(id: string, patch: Partial<IngredientLine>) {
    setRecipe((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));
  }

  function addIngredientFromPantry(template: PantryTemplate) {
    const line: IngredientLine = {
      id: createId("ing"),
      name: template.name,
      packagePrice: template.packagePrice,
      packageQty: template.packageQty,
      packageUnit: template.packageUnit,
      usedQty: template.defaultRecipeQty,
      usedUnit: template.defaultRecipeUnit,
      densityGramsPerCup: template.densityGramsPerCup,
    };
    setRecipe((prev) => ({ ...prev, ingredients: [...prev.ingredients, line] }));
    setPantryQuery("");
    setPantryOpen(false);
    showToast(`Added ${template.name}`);
  }

  function addBlankIngredient() {
    setRecipe((prev) => ({
      ...prev,
      ingredients: [
        ...prev.ingredients,
        {
          id: createId("ing"),
          name: "Custom Ingredient",
          packagePrice: 5.0,
          packageQty: 16,
          packageUnit: "oz",
          usedQty: 4,
          usedUnit: "oz",
        },
      ],
    }));
  }

  function removeIngredient(id: string) {
    setRecipe((prev) => ({
      ...prev,
      ingredients: prev.ingredients.filter((i) => i.id !== id),
    }));
  }

  function addPackagingTemplate(template?: (typeof COMMON_PACKAGING_TEMPLATES)[number]) {
    setRecipe((prev) => ({
      ...prev,
      packaging: [
        ...prev.packaging,
        {
          id: createId("pkg"),
          name: template?.name ?? "Bakery Box / Board",
          packagePrice: template?.packagePrice ?? 20.0,
          packageQty: template?.packageQty ?? 10,
          usedQty: template?.usedQty ?? 1,
        },
      ],
    }));
  }

  function updatePackaging(
    id: string,
    patch: Partial<{ name: string; packagePrice: number; packageQty: number; usedQty: number }>
  ) {
    setRecipe((prev) => ({
      ...prev,
      packaging: prev.packaging.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }

  function removePackaging(id: string) {
    setRecipe((prev) => ({
      ...prev,
      packaging: prev.packaging.filter((p) => p.id !== id),
    }));
  }

  function handleScale(factor: number, label: string) {
    if (!license.active) {
      requestProUpgrade(
        `1-click Cake Pan & Batch Scaling (${label}) is included in BakeMargin Pro ($24 one-time).`
      );
      return;
    }
    setRecipe((prev) => scaleRecipeByFactor(prev, factor));
    setPricingMode("suggested");
    setCustomPriceDraft("");
    showToast(`Scaled recipe (${label})`);
  }

  function handleSaveCurrentRecipe() {
    const existingIndex = savedRecipes.findIndex((r) => r.id === recipe.id);
    const isPresetId = recipe.id.startsWith("preset-");

    if (existingIndex === -1 && !license.active && savedRecipes.length >= FREE_RECIPE_LIMIT) {
      requestProUpgrade(
        `Free plan includes ${FREE_RECIPE_LIMIT} saved recipes. Unlock unlimited recipes + JSON backups for $24 once.`
      );
      return;
    }

    const savedId = isPresetId ? createId("rec") : recipe.id;
    const toSave: Recipe = {
      ...recipe,
      id: savedId,
      updatedAt: new Date().toISOString(),
    };

    const nextList =
      existingIndex >= 0
        ? savedRecipes.map((r, idx) => (idx === existingIndex ? toSave : r))
        : [toSave, ...savedRecipes];

    setRecipe(toSave);
    setSavedRecipes(nextList);
    persistSavedRecipes(nextList);
    showToast(`Saved "${toSave.name}"`);
  }

  function handleDeleteSavedRecipe(id: string) {
    const next = savedRecipes.filter((r) => r.id !== id);
    setSavedRecipes(next);
    persistSavedRecipes(next);
    showToast("Recipe deleted");
  }

  function handleImportRecipes(imported: Recipe[]) {
    const mergedMap = new Map<string, Recipe>();
    for (const r of [...imported, ...savedRecipes]) {
      if (r && r.id && r.name && Array.isArray(r.ingredients)) {
        mergedMap.set(r.id, r);
      }
    }
    const merged = Array.from(mergedMap.values());
    setSavedRecipes(merged);
    persistSavedRecipes(merged);
    showToast(`Imported ${imported.length} recipe(s)`);
  }

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    if (!license.active) {
      requestProUpgrade(
        "Uploading your bakery logo onto white-label PDF quotes is included in BakeMargin Pro ($24 once)."
      );
      e.target.value = "";
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 240;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/png");
        setBrand((prev) => ({ ...prev, logoDataUrl: dataUrl }));
        showToast("Logo added to PDF quote");
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  function handleDownloadPdf() {
    const filename = downloadClientQuotePdf({
      recipe,
      costs,
      brand,
      quote,
      isPro: license.active,
    });
    setQuote((prev) => ({ ...prev, quoteNumber: getNextQuoteNumber() }));
    showToast(`Downloaded ${filename}`);
  }

  async function handleCopyScript(scriptId: string, body: string, isProScript: boolean) {
    if (isProScript && !license.active) {
      requestProUpgrade(
        "Unlock all follow-up & price-objection DM scripts with BakeMargin Pro ($24 once)."
      );
      return;
    }
    try {
      await navigator.clipboard.writeText(body);
      setCopiedId(scriptId);
      showToast("Copied to clipboard");
      window.setTimeout(() => setCopiedId((prev) => (prev === scriptId ? null : prev)), 2200);
    } catch {
      showToast("Select and copy the text manually");
    }
  }

  function handleActivateLicense(next: ProLicenseState) {
    setLicense(next);
    persistProLicense(next);
    showToast("BakeMargin Pro unlocked");
  }

  function handleDeactivateLicense() {
    const empty: ProLicenseState = {
      active: false,
      licenseKey: null,
      activatedAt: null,
    };
    setLicense(empty);
    persistProLicense(empty);
    showToast("License deactivated on this browser");
  }

  // Exact Profit / Loss state
  const isLoss = costs.netProfit < -0.005;
  const isTight =
    !isLoss && (costs.actualMarginPct < 20 || costs.effectiveHourlyWage < recipe.hourlyRate);
  const priceGapToTarget = Math.max(0, costs.suggestedPrice - costs.activePrice);
  const hourlyShortfall = Math.max(0, recipe.hourlyRate - costs.effectiveHourlyWage);
  const isUnderwaterCash = costs.effectiveHourlyWage <= 0;

  // Cost distribution bar segments
  const barBase = Math.max(costs.activePrice, costs.totalBaseCost, 1);
  const pctIngredients = (costs.totalIngredients / barBase) * 100;
  const pctPackaging = (costs.totalPackaging / barBase) * 100;
  const pctLabor = (costs.totalLabor / barBase) * 100;
  const pctOverhead = (costs.overheadCost / barBase) * 100;
  const pctProfit = Math.max(0, (costs.netProfit / barBase) * 100);

  const previewAccent = license.active ? brand.brandColor || "#111110" : "#111110";

  return (
    <div className="min-h-screen bg-[#F7F6F3] pb-24 lg:pb-0">
      {/* Frosted Studio Topbar */}
      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-7 w-7 grid-cols-2 gap-0.5 rounded-lg bg-[#111110] p-1.5">
              <span className="rounded-[2px] bg-white" />
              <span className="rounded-full bg-[#10B981]" />
              <span className="col-span-2 rounded-[2px] bg-white" />
            </span>
            <span className="text-sm font-bold tracking-tight text-[#111110]">
              BakeMargin
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-black/[0.09] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111110] transition hover:border-black/25 hover:bg-[#F7F6F3]"
            >
              <Bookmark className="h-3.5 w-3.5 text-[#66655F]" />
              <span>Saved</span>
              <span className="font-mono-num rounded bg-[#F0EFEA] px-1.5 py-0.5 text-[10px] font-semibold text-[#66655F]">
                {license.active ? savedRecipes.length : `${savedRecipes.length}/${FREE_RECIPE_LIMIT}`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setUpgradeReason(null);
                setUpgradeOpen(true);
              }}
              className={
                license.active
                  ? "inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"
                  : "inline-flex items-center gap-1 rounded-lg bg-[#111110] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#2A2A28]"
              }
            >
              {license.active ? (
                <>
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Pro Active
                </>
              ) : (
                <>
                  Pro · $24
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-75" />
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Editorial Photographic Hero Banner + 4 Visual Preset Cards */}
      <section className="mx-auto max-w-6xl px-4 pt-5 pb-6 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl border border-black/[0.08] bg-[#EFECE6] shadow-[0_12px_36px_-22px_rgba(17,17,16,0.22)]">
          {/* Right-weighted editorial photography backdrop */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activePresetMeta.image}
            alt={activePresetMeta.imageAlt}
            className="absolute inset-0 h-full w-full object-cover object-right transition-opacity duration-500"
          />
          {/* Clean warm-alabaster editorial scrim preserving crisp text contrast on the left */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#F9F8F5] via-[#F9F8F5]/92 to-[#F9F8F5]/15 sm:via-[#F9F8F5]/85 sm:to-transparent" />

          <div className="relative z-10 grid items-center gap-6 px-6 py-7 sm:px-9 sm:py-9 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white/85 px-3 py-1 text-[11px] font-medium text-[#111110] backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {heroEyebrow}
              </div>

              <h1 className="font-editorial mt-3 text-4xl leading-[1.03] tracking-[-0.015em] text-[#111110] sm:text-5xl">
                {heroTitle}
              </h1>

              <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-[#52514C]">
                {heroSubtitle}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => switchToCheckMode(undefined, true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#111110] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#2A2A28]"
                >
                  Check if I&apos;m undercharging
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("quote");
                    workbenchRef.current?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.1] bg-white/90 px-4 py-2.5 text-xs font-semibold text-[#111110] backdrop-blur-sm transition hover:bg-white"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Live PDF Preview
                </button>
              </div>
            </div>

            {/* Subtle floating live glass metric chip over the right photograph on desktop */}
            <div className="hidden justify-end lg:col-span-5 lg:flex">
              <div className="rounded-xl border border-white/60 bg-white/80 px-4 py-3 text-right shadow-lg backdrop-blur-md">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#66655F]">
                  {activePresetMeta.shortLabel} Benchmark
                </p>
                <p className="font-mono-num mt-0.5 text-2xl font-bold text-[#111110]">
                  {formatCurrency(costs.suggestedPrice)}
                </p>
                <p className="font-mono-num text-[11px] font-semibold text-emerald-700">
                  +{formatCurrency(Math.max(0, costs.suggestedPrice - costs.totalBaseCost))} profit ·{" "}
                  {recipe.targetMarginPct}% margin
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 4 Photographic Preset Switcher Cards */}
        <div className="mt-3 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {PRESET_META.map((preset) => {
            const active = recipe.category === preset.slug;
            return (
              <button
                key={preset.slug}
                type="button"
                onClick={() => handleLoadPreset(preset.slug)}
                className={`group flex items-center gap-3 rounded-xl border p-2 text-left transition ${
                  active
                    ? "border-[#111110] bg-white shadow-xs ring-1 ring-[#111110]"
                    : "border-black/[0.07] bg-white/80 hover:border-black/20 hover:bg-white"
                }`}
              >
                <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-[#EFECE6]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={preset.image}
                    alt={preset.shortLabel}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#111110]">
                    {preset.shortLabel}
                  </p>
                  <p className="truncate text-[11px] text-[#66655F]">{preset.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Studio App Shell: Left Workbench + Right Pricing Terminal */}
      <main className="mx-auto grid max-w-6xl gap-6 px-4 sm:px-6 lg:grid-cols-12 lg:items-start">
        {/* LEFT COLUMN (7 cols): Tabbed Workbench */}
        <div ref={workbenchRef} className="lg:col-span-7">
          <div className="flex items-center justify-between gap-2 border-b border-black/[0.08]">
            <div className="flex items-center gap-1" role="tablist">
              {(
                [
                  { id: "costing", label: "Recipe & Costs", icon: SlidersHorizontal },
                  { id: "quote", label: "Client PDF Quote", icon: FileText },
                  { id: "scripts", label: "DM Scripts", icon: MessageSquare },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold transition sm:text-sm ${
                      active
                        ? "text-[#111110]"
                        : "text-[#66655F] hover:text-[#111110]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                    {active && (
                      <span className="absolute inset-x-0 -bottom-px h-0.5 bg-[#111110]" />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleSaveCurrentRecipe}
              className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#66655F] transition hover:bg-black/[0.05] hover:text-[#111110] sm:inline-flex"
            >
              <Save className="h-3.5 w-3.5" />
              Save
            </button>
          </div>

          {/* TAB 1: RECIPE & COSTS WORKBENCH */}
          {activeTab === "costing" && (
            <div className="mt-4 space-y-4">
              {/* Recipe Identity + Yield + Scale Strip */}
              <div className="studio-card rounded-2xl p-4 sm:p-5">
                <div className="grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-7">
                    <label className="text-[11px] font-medium text-[#66655F]">
                      Recipe / Order Title
                    </label>
                    <input
                      type="text"
                      value={recipe.name}
                      onChange={(e) =>
                        setRecipe((prev) => ({ ...prev, name: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-3 py-2 text-sm font-medium text-[#111110] transition focus:border-[#111110] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:col-span-5">
                    <div>
                      <label className="text-[11px] font-medium text-[#66655F]">
                        Yield Qty
                      </label>
                      <input
                        type="number"
                        min={1}
                        step={1}
                        value={recipe.yieldCount}
                        onChange={(e) =>
                          setRecipe((prev) => ({
                            ...prev,
                            yieldCount: Math.max(1, Number(e.target.value) || 1),
                          }))
                        }
                        className="font-mono-num mt-1 w-full rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-3 py-2 text-sm font-semibold text-[#111110] focus:border-[#111110] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-[#66655F]">
                        Unit
                      </label>
                      <input
                        type="text"
                        value={recipe.yieldLabel}
                        onChange={(e) =>
                          setRecipe((prev) => ({
                            ...prev,
                            yieldLabel: e.target.value,
                          }))
                        }
                        placeholder="servings"
                        className="mt-1 w-full rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-3 py-2 text-sm text-[#111110] focus:border-[#111110] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Pan/Batch Scale Bar */}
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#66655F]">
                    Pan &amp; batch scaler
                    {!license.active && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-[#F0EFEA] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#111110]">
                        <Lock className="h-2.5 w-2.5" /> Pro
                      </span>
                    )}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {CAKE_PAN_MULTIPLIERS.map((m) => (
                      <button
                        key={m.label}
                        type="button"
                        title={m.hint}
                        onClick={() => handleScale(m.factor, m.label)}
                        className="rounded-md border border-black/[0.09] bg-[#F7F6F3] px-2 py-1 text-[11px] font-medium text-[#111110] transition hover:border-[#111110] hover:bg-white"
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Ingredients Ledger */}
              <div className="studio-card overflow-hidden rounded-2xl">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] px-4 py-3.5 sm:px-5">
                  <div>
                    <h2 className="text-sm font-semibold text-[#111110]">
                      Ingredients
                    </h2>
                    <p className="text-xs text-[#66655F]">
                      US cups, sticks, oz &amp; lb convert automatically by real baking density.
                    </p>
                  </div>
                  <span className="font-mono-num text-sm font-semibold text-[#111110]">
                    {formatCurrency(costs.totalIngredients)}
                  </span>
                </div>

                {/* Searchable Pantry Add Bar */}
                <div className="relative border-b border-black/[0.06] bg-[#F7F6F3]/60 px-4 py-2.5 sm:px-5">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#8A8982]" />
                      <input
                        type="text"
                        value={pantryQuery}
                        onFocus={() => setPantryOpen(true)}
                        onChange={(e) => {
                          setPantryQuery(e.target.value);
                          setPantryOpen(true);
                        }}
                        placeholder="Add US grocery item (butter, flour, vanilla, meringue powder...)"
                        className="w-full rounded-lg border border-black/[0.09] bg-white py-1.5 pl-8 pr-3 text-xs text-[#111110] placeholder:text-[#8A8982] focus:border-[#111110] focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={addBlankIngredient}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-black/[0.09] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111110] transition hover:border-[#111110]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Custom
                    </button>
                  </div>

                  {pantryOpen && (
                    <div className="absolute left-4 right-4 z-20 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-black/[0.1] bg-white shadow-xl sm:left-5 sm:right-5">
                      <div className="flex items-center justify-between border-b border-black/[0.06] bg-[#F7F6F3] px-3 py-1.5 text-[11px] font-medium text-[#66655F]">
                        <span>US Grocery Averages</span>
                        <button
                          type="button"
                          onClick={() => setPantryOpen(false)}
                          className="font-semibold text-[#111110] hover:underline"
                        >
                          Close
                        </button>
                      </div>
                      {filteredPantry.length === 0 ? (
                        <p className="p-3 text-xs text-[#66655F]">
                          No match — click Custom to add your own item.
                        </p>
                      ) : (
                        filteredPantry.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => addIngredientFromPantry(item)}
                            className="flex w-full items-center justify-between border-b border-black/[0.04] px-3 py-2 text-left text-xs transition last:border-b-0 hover:bg-[#F7F6F3]"
                          >
                            <div>
                              <p className="font-medium text-[#111110]">{item.name}</p>
                              <p className="text-[10px] text-[#66655F]">{item.category}</p>
                            </div>
                            <span className="font-mono-num text-[11px] text-[#66655F]">
                              {formatCurrency(item.packagePrice)} / {item.packageQty}{" "}
                              {item.packageUnit.replace("_", " ")}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {/* Crisp Zero-Overlap 2-Row Ledger */}
                <div className="divide-y divide-black/[0.05]">
                  {recipe.ingredients.map((item) => {
                    const lineInfo = costs.ingredientCosts[item.id] ?? {
                      id: item.id,
                      cost: 0,
                      unitWarning: null,
                    };
                    return (
                      <div
                        key={item.id}
                        className="group px-4 py-3 transition hover:bg-[#F7F6F3]/75 sm:px-5"
                      >
                        {/* Row 1: Full-width Name + Exact Cost + Delete */}
                        <div className="flex items-center justify-between gap-3">
                          <input
                            type="text"
                            value={item.name}
                            aria-label="Ingredient name"
                            onChange={(e) =>
                              updateIngredient(item.id, { name: e.target.value })
                            }
                            className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-[#111110] focus:outline-none sm:text-[13px]"
                          />
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="font-mono-num rounded-md bg-[#F7F6F3] px-2 py-0.5 text-xs font-semibold text-[#111110] ring-1 ring-black/[0.06]">
                              {formatCurrency(lineInfo.cost)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeIngredient(item.id)}
                              aria-label={`Remove ${item.name}`}
                              className="rounded p-1 text-[#A8A6A0] transition hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Row 2: Clean Package vs. Used Strip (Zero Overlap) */}
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#66655F]">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-medium uppercase tracking-wider text-[#8A8982]">
                              Pack
                            </span>
                            <div className="relative">
                              <span className="font-mono-num pointer-events-none absolute left-2 top-1 text-[11px] text-[#8A8982]">
                                $
                              </span>
                              <input
                                type="number"
                                min={0}
                                step={0.01}
                                value={item.packagePrice}
                                aria-label="Package price"
                                onChange={(e) =>
                                  updateIngredient(item.id, {
                                    packagePrice: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="font-mono-num w-[74px] rounded-md border border-black/[0.09] bg-white py-1 pl-4 pr-1.5 text-xs text-[#111110] focus:border-[#111110] focus:outline-none"
                              />
                            </div>
                            <span className="text-[#A8A6A0]">/</span>
                            <input
                              type="number"
                              min={0.01}
                              step={0.1}
                              value={item.packageQty}
                              aria-label="Package quantity"
                              onChange={(e) =>
                                updateIngredient(item.id, {
                                  packageQty: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="font-mono-num w-14 rounded-md border border-black/[0.09] bg-white px-2 py-1 text-xs text-[#111110] focus:border-[#111110] focus:outline-none"
                            />
                            <select
                              value={item.packageUnit}
                              aria-label="Package unit"
                              onChange={(e) =>
                                updateIngredient(item.id, {
                                  packageUnit: e.target.value as UnitType,
                                })
                              }
                              className="rounded-md border border-black/[0.09] bg-white px-1.5 py-1 text-xs text-[#66655F] focus:border-[#111110] focus:outline-none"
                            >
                              {UNIT_OPTIONS.map((u) => (
                                <option key={u.value} value={u.value}>
                                  {u.shortLabel}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#111110]">
                              Used
                            </span>
                            <input
                              type="number"
                              min={0}
                              step={0.1}
                              value={item.usedQty}
                              aria-label="Used quantity"
                              onChange={(e) =>
                                updateIngredient(item.id, {
                                  usedQty: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="font-mono-num w-16 rounded-md border border-black/20 bg-[#F7F6F3] px-2 py-1 text-xs font-semibold text-[#111110] focus:border-[#111110] focus:bg-white focus:outline-none"
                            />
                            <select
                              value={item.usedUnit}
                              aria-label="Used unit"
                              onChange={(e) =>
                                updateIngredient(item.id, {
                                  usedUnit: e.target.value as UnitType,
                                })
                              }
                              className="rounded-md border border-black/20 bg-[#F7F6F3] px-1.5 py-1 text-xs font-medium text-[#111110] focus:border-[#111110] focus:bg-white focus:outline-none"
                            >
                              {UNIT_OPTIONS.map((u) => (
                                <option key={u.value} value={u.value}>
                                  {u.shortLabel}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {lineInfo.unitWarning && (
                          <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-amber-700">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            {lineInfo.unitWarning}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Packaging Ledger */}
              <div className="studio-card overflow-hidden rounded-2xl">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] px-4 py-3.5 sm:px-5">
                  <h2 className="text-sm font-semibold text-[#111110]">
                    Packaging &amp; Boards
                  </h2>
                  <div className="flex items-center gap-2">
                    <select
                      defaultValue=""
                      aria-label="Add packaging item"
                      onChange={(e) => {
                        const idx = Number(e.target.value);
                        if (!Number.isNaN(idx) && COMMON_PACKAGING_TEMPLATES[idx]) {
                          addPackagingTemplate(COMMON_PACKAGING_TEMPLATES[idx]);
                        }
                        e.target.value = "";
                      }}
                      className="max-w-[190px] rounded-md border border-black/[0.09] bg-[#F7F6F3] px-2 py-1 text-xs text-[#111110] focus:border-[#111110] focus:outline-none"
                    >
                      <option value="">+ Add box / drum...</option>
                      {COMMON_PACKAGING_TEMPLATES.map((t, idx) => (
                        <option key={t.name} value={idx}>
                          {t.name} ({formatCurrency(t.packagePrice)}/{t.packageQty})
                        </option>
                      ))}
                    </select>
                    <span className="font-mono-num text-sm font-semibold text-[#111110]">
                      {formatCurrency(costs.totalPackaging)}
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-black/[0.05]">
                  {recipe.packaging.map((pkg) => {
                    const lineCost = costs.packagingCosts[pkg.id] ?? 0;
                    return (
                      <div
                        key={pkg.id}
                        className="px-4 py-3 transition hover:bg-[#F7F6F3]/75 sm:px-5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <input
                            type="text"
                            value={pkg.name}
                            aria-label="Packaging name"
                            onChange={(e) =>
                              updatePackaging(pkg.id, { name: e.target.value })
                            }
                            className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-[#111110] focus:outline-none sm:text-[13px]"
                          />
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="font-mono-num rounded-md bg-[#F7F6F3] px-2 py-0.5 text-xs font-semibold text-[#111110] ring-1 ring-black/[0.06]">
                              {formatCurrency(lineCost)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removePackaging(pkg.id)}
                              aria-label={`Remove ${pkg.name}`}
                              className="rounded p-1 text-[#A8A6A0] transition hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#66655F]">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-medium uppercase tracking-wider text-[#8A8982]">
                              Pack
                            </span>
                            <div className="relative">
                              <span className="font-mono-num pointer-events-none absolute left-2 top-1 text-[11px] text-[#8A8982]">
                                $
                              </span>
                              <input
                                type="number"
                                min={0}
                                step={0.01}
                                value={pkg.packagePrice}
                                aria-label="Pack price"
                                onChange={(e) =>
                                  updatePackaging(pkg.id, {
                                    packagePrice: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="font-mono-num w-[74px] rounded-md border border-black/[0.09] bg-white py-1 pl-4 pr-1.5 text-xs text-[#111110] focus:border-[#111110] focus:outline-none"
                              />
                            </div>
                            <span className="text-[#A8A6A0]">/</span>
                            <input
                              type="number"
                              min={1}
                              step={1}
                              value={pkg.packageQty}
                              aria-label="Pack quantity"
                              onChange={(e) =>
                                updatePackaging(pkg.id, {
                                  packageQty: Math.max(1, Number(e.target.value) || 1),
                                })
                              }
                              className="font-mono-num w-14 rounded-md border border-black/[0.09] bg-white px-2 py-1 text-xs text-[#111110] focus:border-[#111110] focus:outline-none"
                            />
                            <span className="text-[#8A8982]">pcs</span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#111110]">
                              Used
                            </span>
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={pkg.usedQty}
                              aria-label="Used count"
                              onChange={(e) =>
                                updatePackaging(pkg.id, {
                                  usedQty: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="font-mono-num w-16 rounded-md border border-black/20 bg-[#F7F6F3] px-2 py-1 text-xs font-semibold text-[#111110] focus:border-[#111110] focus:bg-white focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Labor, Overhead & Target Margin */}
              <div className="studio-card rounded-2xl p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#111110]">
                    Labor, Overhead &amp; Margin
                  </h2>
                  <span className="font-mono-num text-xs font-medium text-[#66655F]">
                    {costs.totalHours.toFixed(2)} hrs · {formatCurrency(costs.totalLabor)}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <label className="text-[11px] font-medium text-[#66655F]">
                      Prep / Clean (h)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={0.25}
                      value={recipe.prepHours}
                      onChange={(e) =>
                        setRecipe((prev) => ({
                          ...prev,
                          prepHours: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="font-mono-num mt-1 w-full rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-2.5 py-1.5 text-sm font-semibold focus:border-[#111110] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-[#66655F]">
                      Bake / Cool (h)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={0.25}
                      value={recipe.bakingHours}
                      onChange={(e) =>
                        setRecipe((prev) => ({
                          ...prev,
                          bakingHours: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="font-mono-num mt-1 w-full rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-2.5 py-1.5 text-sm font-semibold focus:border-[#111110] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-[#66655F]">
                      Decorating (h)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={0.25}
                      value={recipe.decoratingHours}
                      onChange={(e) =>
                        setRecipe((prev) => ({
                          ...prev,
                          decoratingHours: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="font-mono-num mt-1 w-full rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-2.5 py-1.5 text-sm font-semibold focus:border-[#111110] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-[#66655F]">
                      Hourly Wage ($)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={recipe.hourlyRate}
                      onChange={(e) =>
                        setRecipe((prev) => ({
                          ...prev,
                          hourlyRate: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="font-mono-num mt-1 w-full rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-2.5 py-1.5 text-sm font-semibold focus:border-[#111110] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4 grid gap-4 border-t border-black/[0.06] pt-4 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#66655F]">
                        Kitchen Overhead
                      </span>
                      <span className="font-mono-num font-semibold text-[#111110]">
                        {recipe.overheadPct}% ({formatCurrency(costs.overheadCost)})
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={30}
                      step={1}
                      value={recipe.overheadPct}
                      onChange={(e) =>
                        setRecipe((prev) => ({
                          ...prev,
                          overheadPct: Number(e.target.value),
                        }))
                      }
                      className="mt-2 w-full"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#66655F]">
                        Target Profit Margin
                      </span>
                      <span className="font-mono-num font-semibold text-emerald-700">
                        {recipe.targetMarginPct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={65}
                      step={1}
                      value={recipe.targetMarginPct}
                      onChange={(e) => {
                        setPricingMode("suggested");
                        setCustomPriceDraft("");
                        setRecipe((prev) => ({
                          ...prev,
                          targetMarginPct: Number(e.target.value),
                          customSellingPrice: null,
                        }));
                      }}
                      className="mt-2 w-full"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CLIENT PDF QUOTE STUDIO + ARCHITECTURAL PAPER PREVIEW */}
          {activeTab === "quote" && (
            <div className="mt-4 space-y-5">
              {/* Studio Drafting Surface with Elevated Live Quote Paper */}
              <div className="paper-grid-bg rounded-2xl border border-black/[0.08] p-4 sm:p-6">
                <div className="mx-auto overflow-hidden rounded-xl border border-black/[0.08] bg-white shadow-[0_20px_50px_-20px_rgba(17,17,16,0.25)]">
                  <div
                    className="h-2 w-full"
                    style={{ backgroundColor: previewAccent }}
                  />
                  <div className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/[0.07] pb-4">
                      <div className="flex items-center gap-3">
                        {license.active && brand.logoDataUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={brand.logoDataUrl}
                            alt="Bakery logo"
                            className="h-11 w-11 rounded-lg border border-black/[0.08] object-contain p-0.5"
                          />
                        )}
                        <div>
                          <p className="font-editorial text-2xl leading-none text-[#111110]">
                            {brand.bakeryName || "Your Bakery Studio"}
                          </p>
                          <p className="mt-1 text-[11px] text-[#66655F]">
                            {[brand.cityState, brand.instagramHandle, brand.email]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p
                          className="text-[10px] font-bold uppercase tracking-[0.14em]"
                          style={{ color: previewAccent }}
                        >
                          Custom Quote
                        </p>
                        <p className="font-mono-num mt-0.5 text-xs font-semibold text-[#111110]">
                          {quote.quoteNumber}
                        </p>
                        <p className="text-[11px] text-[#66655F]">
                          Event: {formatShortDate(quote.eventDate)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#F7F6F3] px-3.5 py-2.5 text-xs">
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8A8982]">
                          Prepared For
                        </span>
                        <p className="font-semibold text-[#111110]">
                          {quote.clientName.trim() || "Valued Client"}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8A8982]">
                          Fulfillment
                        </span>
                        <p className="font-medium text-[#111110]">{quote.fulfillment}</p>
                      </div>
                    </div>

                    <div className="mt-4 divide-y divide-black/[0.06] border-y border-black/[0.06] text-xs">
                      <div className="flex items-start justify-between gap-4 py-3">
                        <div>
                          <p className="font-semibold text-[#111110]">{recipe.name}</p>
                          <p className="text-[11px] text-[#66655F]">
                            {recipe.yieldCount} {recipe.yieldLabel} ({formatCurrency(costs.pricePerUnit)} ea)
                          </p>
                        </div>
                        <span className="font-mono-num font-semibold text-[#111110]">
                          {formatCurrency(costs.activePrice)}
                        </span>
                      </div>
                      {costs.deliveryOrRushFee > 0 && (
                        <div className="flex items-center justify-between py-2.5">
                          <span className="text-[#66655F]">{quote.fulfillment} / Rush Fee</span>
                          <span className="font-mono-num font-medium text-[#111110]">
                            {formatCurrency(costs.deliveryOrRushFee)}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#66655F]">
                          Estimated Total:{" "}
                          <span className="font-mono-num font-bold text-[#111110]">
                            {formatCurrency(costs.grandTotal)}
                          </span>
                        </p>
                        <p className="text-[11px] text-[#66655F]">
                          Balance prior to {quote.fulfillment.toLowerCase()}:{" "}
                          <span className="font-mono-num font-medium text-[#111110]">
                            {formatCurrency(costs.balanceDue)}
                          </span>
                        </p>
                      </div>
                      <div
                        className="rounded-lg px-3.5 py-2 text-xs font-semibold text-white"
                        style={{ backgroundColor: previewAccent }}
                      >
                        {recipe.depositPct}% Retainer: {formatCurrency(costs.depositAmount)}
                      </div>
                    </div>

                    {!license.active && (
                      <div className="mt-4 flex items-center justify-between rounded-md bg-[#F2F1EC] px-3 py-1.5 text-[10px] text-[#66655F]">
                        <span>Quote created with BakeMargin · bakemargin.vercel.app</span>
                        <button
                          type="button"
                          onClick={() =>
                            requestProUpgrade(
                              "Remove the BakeMargin footer and add your bakery logo + custom brand color for $24 once."
                            )
                          }
                          className="font-semibold text-[#111110] underline"
                        >
                          Remove in Pro
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Quote Fields & Branding Controls */}
              <div className="studio-card rounded-2xl p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] pb-4">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#111110]">
                      Brand Accent &amp; Logo
                      {!license.active && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-[#F0EFEA] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#111110]">
                          <Lock className="h-2.5 w-2.5" /> Pro
                        </span>
                      )}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      {BRAND_SWATCHES.map((swatch) => {
                        const selected = brand.brandColor === swatch.hex;
                        return (
                          <button
                            key={swatch.hex}
                            type="button"
                            title={swatch.name}
                            onClick={() => {
                              if (!license.active && swatch.hex !== "#111110") {
                                requestProUpgrade(
                                  "Custom PDF brand colors and white-label exports are included in BakeMargin Pro ($24 once)."
                                );
                                return;
                              }
                              setBrand((prev) => ({ ...prev, brandColor: swatch.hex }));
                            }}
                            className={`h-5 w-5 rounded-full transition ${
                              selected
                                ? "ring-2 ring-[#111110] ring-offset-2"
                                : "opacity-75 hover:opacity-100"
                            }`}
                            style={{ backgroundColor: swatch.hex }}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {brand.logoDataUrl && license.active && (
                      <button
                        type="button"
                        onClick={() =>
                          setBrand((prev) => ({ ...prev, logoDataUrl: null }))
                        }
                        className="text-xs text-[#66655F] hover:text-red-600"
                      >
                        Remove
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (!license.active) {
                          requestProUpgrade(
                            "Upload your bakery logo onto white-label PDF quotes with BakeMargin Pro ($24 once)."
                          );
                          return;
                        }
                        logoInputRef.current?.click();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-3 py-1.5 text-xs font-medium text-[#111110] transition hover:border-[#111110] hover:bg-white"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      {brand.logoDataUrl && license.active ? "Change Logo" : "Upload Logo"}
                    </button>
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-medium text-[#66655F]">
                      Bakery Name
                    </label>
                    <input
                      type="text"
                      value={brand.bakeryName}
                      onChange={(e) =>
                        setBrand((prev) => ({ ...prev, bakeryName: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-3 py-1.5 text-sm focus:border-[#111110] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-[#66655F]">
                      Instagram / Website
                    </label>
                    <input
                      type="text"
                      value={brand.instagramHandle}
                      onChange={(e) =>
                        setBrand((prev) => ({
                          ...prev,
                          instagramHandle: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-3 py-1.5 text-sm focus:border-[#111110] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-[#66655F]">
                      Your Email
                    </label>
                    <input
                      type="email"
                      value={brand.email}
                      onChange={(e) =>
                        setBrand((prev) => ({ ...prev, email: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-3 py-1.5 text-sm focus:border-[#111110] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-[#66655F]">
                      City, State
                    </label>
                    <input
                      type="text"
                      value={brand.cityState}
                      onChange={(e) =>
                        setBrand((prev) => ({ ...prev, cityState: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-3 py-1.5 text-sm focus:border-[#111110] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-[#66655F]">
                      Client Name
                    </label>
                    <input
                      type="text"
                      value={quote.clientName}
                      placeholder="Sarah Miller"
                      onChange={(e) =>
                        setQuote((prev) => ({ ...prev, clientName: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-3 py-1.5 text-sm focus:border-[#111110] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-[#66655F]">
                      Event / Pickup Date
                    </label>
                    <input
                      type="date"
                      value={quote.eventDate}
                      onChange={(e) =>
                        setQuote((prev) => ({ ...prev, eventDate: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-3 py-1.5 text-sm focus:border-[#111110] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-[#66655F]">
                      Fulfillment
                    </label>
                    <select
                      value={quote.fulfillment}
                      onChange={(e) =>
                        setQuote((prev) => ({
                          ...prev,
                          fulfillment: e.target.value as QuoteDetails["fulfillment"],
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-3 py-1.5 text-sm focus:border-[#111110] focus:bg-white focus:outline-none"
                    >
                      <option value="Local Pickup">Local Pickup</option>
                      <option value="Local Delivery">Local Delivery</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-medium text-[#66655F]">
                        Delivery / Rush ($)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={5}
                        value={recipe.deliveryOrRushFee}
                        onChange={(e) =>
                          setRecipe((prev) => ({
                            ...prev,
                            deliveryOrRushFee: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="font-mono-num mt-1 w-full rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-2.5 py-1.5 text-sm font-semibold focus:border-[#111110] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-[#66655F]">
                        Retainer (%)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={5}
                        value={recipe.depositPct}
                        onChange={(e) =>
                          setRecipe((prev) => ({
                            ...prev,
                            depositPct: Math.max(
                              0,
                              Math.min(100, Number(e.target.value) || 0)
                            ),
                          }))
                        }
                        className="font-mono-num mt-1 w-full rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-2.5 py-1.5 text-sm font-semibold focus:border-[#111110] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid gap-3">
                  <div>
                    <label className="text-[11px] font-medium text-[#66655F]">
                      Design &amp; Flavor Notes
                    </label>
                    <textarea
                      rows={2}
                      value={quote.orderNotes}
                      onChange={(e) =>
                        setQuote((prev) => ({ ...prev, orderNotes: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-3 py-2 text-xs focus:border-[#111110] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-[#66655F]">
                      Cottage Food &amp; Allergen Notice (PDF Footer)
                    </label>
                    <textarea
                      rows={2}
                      value={brand.cottageFoodNotice}
                      onChange={(e) =>
                        setBrand((prev) => ({
                          ...prev,
                          cottageFoodNotice: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-3 py-2 text-xs text-[#66655F] focus:border-[#111110] focus:bg-white focus:text-[#111110] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#111110] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2A2A28]"
                >
                  <Download className="h-4 w-4" />
                  Download Client PDF Quote
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: CLIENT DM & SMS SCRIPTS */}
          {activeTab === "scripts" && (
            <div className="mt-4 space-y-3">
              {dmScripts.map((script) => {
                const locked = script.isPro && !license.active;
                return (
                  <div key={script.id} className="studio-card rounded-2xl p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="flex items-center gap-1.5 text-sm font-semibold text-[#111110]">
                          {script.title}
                          {locked && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-[#F0EFEA] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#111110]">
                              <Lock className="h-2.5 w-2.5" /> Pro
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-xs text-[#66655F]">{script.subtitle}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyScript(script.id, script.body, script.isPro)
                        }
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-black/[0.09] bg-[#F7F6F3] px-3 py-1.5 text-xs font-semibold text-[#111110] transition hover:border-[#111110] hover:bg-white"
                      >
                        {copiedId === script.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            Copied
                          </>
                        ) : locked ? (
                          <>
                            <Lock className="h-3.5 w-3.5" />
                            Unlock
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                    <p
                      className={`mt-3 whitespace-pre-line rounded-xl bg-[#F7F6F3] p-3.5 text-xs leading-relaxed text-[#3F3E3B] ${
                        locked ? "select-none blur-[3px]" : ""
                      }`}
                    >
                      {script.body}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN (5 cols): High-Contrast Obsidian & White Pricing Terminal */}
        <aside ref={terminalRef} className="lg:sticky lg:top-20 lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-black/[0.09] bg-white shadow-[0_14px_40px_-20px_rgba(17,17,16,0.22)]">
            {/* Dark Obsidian Precision Header */}
            <div className="bg-[#111110] p-5 text-white sm:p-6">
              {/* Sleek Mode Toggle */}
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-white/[0.08] p-1">
                <button
                  type="button"
                  onClick={switchToSuggestedMode}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                    pricingMode === "suggested"
                      ? "bg-white text-[#111110] shadow-xs"
                      : "text-white/70 hover:text-white"
                  }`}
                >
                  Suggested Price
                </button>
                <button
                  type="button"
                  onClick={() => switchToCheckMode()}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                    pricingMode === "check"
                      ? isLoss
                        ? "bg-red-500 text-white shadow-xs"
                        : "bg-emerald-500 text-[#111110] shadow-xs"
                      : "text-white/70 hover:text-white"
                  }`}
                >
                  Check My Price
                </button>
              </div>

              {/* Price + Live SVG Margin Ring */}
              <div className="mt-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/55">
                    {pricingMode === "check" && recipe.customSellingPrice !== null
                      ? "Testing Your Price"
                      : `Recommended (${recipe.targetMarginPct}% margin)`}
                  </p>
                  <p className="font-mono-num mt-1 text-4xl font-bold tracking-tight text-white">
                    {formatCurrency(costs.grandTotal)}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-white/65">
                    <span className="font-mono-num">
                      {formatCurrency(costs.pricePerUnit)} /{" "}
                      {recipe.yieldLabel.replace(/s$/, "") || "serving"}
                    </span>
                    <span className="text-white/25">·</span>
                    <span
                      className={`font-mono-num font-semibold ${
                        isLoss
                          ? "text-red-400"
                          : isTight
                          ? "text-amber-300"
                          : "text-emerald-400"
                      }`}
                    >
                      {costs.effectiveHourlyWage < 0
                        ? `-${formatCurrency(Math.abs(costs.effectiveHourlyWage))}`
                        : formatCurrency(costs.effectiveHourlyWage)}
                      /hr real pay
                    </span>
                  </div>
                </div>

                <MarginRingGauge
                  marginPct={costs.actualMarginPct}
                  isLoss={isLoss}
                  isTight={isTight}
                />
              </div>
            </div>

            {/* Reality Check Input Bar (when Check My Price is active) */}
            {pricingMode === "check" && (
              <div className="border-b border-black/[0.06] bg-[#F7F6F3] px-5 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="check-my-price-input"
                    className="text-xs font-semibold text-[#111110]"
                  >
                    What do you charge today?
                  </label>
                  <button
                    type="button"
                    onClick={switchToSuggestedMode}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#66655F] hover:text-[#111110]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                </div>

                <div className="mt-2 flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className="font-mono-num pointer-events-none absolute left-3 top-2 text-base font-bold text-[#66655F]">
                      $
                    </span>
                    <input
                      ref={customPriceInputRef}
                      id="check-my-price-input"
                      type="number"
                      min={1}
                      step={1}
                      value={customPriceDraft}
                      placeholder={costs.suggestedPrice.toFixed(0)}
                      onChange={(e) => applyCustomPrice(e.target.value)}
                      className="font-mono-num w-full rounded-xl border-2 border-[#111110] bg-white py-1.5 pl-7 pr-3 text-lg font-bold text-[#111110] focus:outline-none"
                    />
                  </div>
                  <div className="flex gap-1">
                    {quickTestPrices.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => applyCustomPrice(String(amt))}
                        className={`font-mono-num rounded-lg border px-2 py-2 text-xs font-semibold transition ${
                          Number(customPriceDraft) === amt
                            ? "border-[#111110] bg-[#111110] text-white"
                            : "border-black/[0.1] bg-white text-[#111110] hover:border-[#111110]"
                        }`}
                      >
                        ${amt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* White Accounting Body */}
            <div className="p-5 sm:p-6">
              {/* UNMISTAKABLE PROFIT / LOSS VERDICT CARD */}
              <div
                className={`rounded-xl border p-3.5 ${
                  isLoss
                    ? "border-red-300 bg-red-50"
                    : isTight
                    ? "border-amber-300 bg-amber-50"
                    : "border-emerald-200 bg-emerald-50/75"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      isLoss
                        ? "bg-red-600 text-white"
                        : isTight
                        ? "bg-amber-600 text-white"
                        : "bg-emerald-600 text-white"
                    }`}
                  >
                    {isLoss
                      ? "NO PROFIT · LOSING MONEY"
                      : isTight
                      ? "LOW PROFIT · TIGHT MARGIN"
                      : "PROFITABLE ORDER"}
                  </span>

                  {isLoss && (
                    <button
                      type="button"
                      onClick={switchToSuggestedMode}
                      className="font-mono-num rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white transition hover:bg-red-700"
                    >
                      Fix to {formatCurrency(costs.suggestedPrice)}
                    </button>
                  )}
                </div>

                <p
                  className={`mt-2 text-sm font-bold ${
                    isLoss
                      ? "text-red-950"
                      : isTight
                      ? "text-amber-950"
                      : "text-emerald-950"
                  }`}
                >
                  {isLoss ? (
                    <>
                      You lose{" "}
                      <span className="font-mono-num underline decoration-red-400 decoration-2">
                        {formatCurrency(Math.abs(costs.netProfit))}
                      </span>{" "}
                      below your true cost on this order.
                    </>
                  ) : isTight ? (
                    <>
                      Only{" "}
                      <span className="font-mono-num">
                        {formatCurrency(costs.netProfit)}
                      </span>{" "}
                      profit left after materials &amp; labor.
                    </>
                  ) : (
                    <>
                      You keep{" "}
                      <span className="font-mono-num">
                        {formatCurrency(costs.netProfit)}
                      </span>{" "}
                      pure business profit on top of your wage.
                    </>
                  )}
                </p>

                <p
                  className={`mt-1 text-xs leading-relaxed ${
                    isLoss
                      ? "text-red-800"
                      : isTight
                      ? "text-amber-900"
                      : "text-emerald-900"
                  }`}
                >
                  {isLoss ? (
                    isUnderwaterCash ? (
                      <>
                        Doesn&apos;t cover ingredients, boxes &amp; utilities — you&apos;re paying out of pocket ($0/hr).
                      </>
                    ) : (
                      <>
                        Real hourly pay drops to{" "}
                        <strong className="font-mono-num">
                          {formatCurrency(costs.effectiveHourlyWage)}/hr
                        </strong>{" "}
                        ({formatCurrency(hourlyShortfall)}/hr under your ${recipe.hourlyRate}/hr rate). Raise by{" "}
                        <strong className="font-mono-num">
                          {formatCurrency(priceGapToTarget)}
                        </strong>{" "}
                        for {recipe.targetMarginPct}% margin.
                      </>
                    )
                  ) : isTight ? (
                    <>
                      Raise to{" "}
                      <button
                        type="button"
                        onClick={switchToSuggestedMode}
                        className="font-mono-num font-bold underline"
                      >
                        {formatCurrency(costs.suggestedPrice)}
                      </button>{" "}
                      to protect against rush jobs and grocery spikes.
                    </>
                  ) : (
                    <>
                      Covers all materials, overhead &amp; your ${recipe.hourlyRate}/hr wage — total take-home is{" "}
                      <strong className="font-mono-num">
                        {formatCurrency(costs.effectiveHourlyWage)}/hr
                      </strong>
                      .
                    </>
                  )}
                </p>
              </div>

              {/* Minimal Proportional Cost Bar */}
              <div className="mt-5">
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#F0EFEA]">
                  <div
                    style={{ width: `${Math.min(100, pctIngredients)}%` }}
                    className="bg-[#111110]"
                    title="Ingredients"
                  />
                  <div
                    style={{ width: `${Math.min(100, pctPackaging)}%` }}
                    className="bg-[#66655F]"
                    title="Packaging"
                  />
                  <div
                    style={{ width: `${Math.min(100, pctLabor)}%` }}
                    className="bg-[#A8A6A0]"
                    title="Labor"
                  />
                  <div
                    style={{ width: `${Math.min(100, pctOverhead)}%` }}
                    className="bg-[#D4D2CC]"
                    title="Overhead"
                  />
                  <div
                    style={{ width: `${Math.min(100, pctProfit)}%` }}
                    className="bg-emerald-500"
                    title="Net Profit"
                  />
                </div>

                {/* Crisp Ledger */}
                <dl className="mt-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <dt className="flex items-center gap-2 text-[#66655F]">
                      <span className="h-2 w-2 rounded-full bg-[#111110]" />
                      Ingredients ({recipe.ingredients.length})
                    </dt>
                    <dd className="font-mono-num font-medium text-[#111110]">
                      {formatCurrency(costs.totalIngredients)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="flex items-center gap-2 text-[#66655F]">
                      <span className="h-2 w-2 rounded-full bg-[#66655F]" />
                      Packaging &amp; boxes
                    </dt>
                    <dd className="font-mono-num font-medium text-[#111110]">
                      {formatCurrency(costs.totalPackaging)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="flex items-center gap-2 text-[#66655F]">
                      <span className="h-2 w-2 rounded-full bg-[#A8A6A0]" />
                      Your labor ({costs.totalHours.toFixed(2)}h × ${recipe.hourlyRate})
                    </dt>
                    <dd className="font-mono-num font-medium text-[#111110]">
                      {formatCurrency(costs.totalLabor)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="flex items-center gap-2 text-[#66655F]">
                      <span className="h-2 w-2 rounded-full bg-[#D4D2CC]" />
                      Overhead ({recipe.overheadPct}%)
                    </dt>
                    <dd className="font-mono-num font-medium text-[#111110]">
                      {formatCurrency(costs.overheadCost)}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between border-t border-black/[0.06] pt-2">
                    <dt className="font-medium text-[#66655F]">True Break-Even Cost</dt>
                    <dd className="font-mono-num font-semibold text-[#111110]">
                      {formatCurrency(costs.totalBaseCost)}
                    </dd>
                  </div>

                  <div
                    className={`flex items-center justify-between rounded-lg px-2.5 py-2 ${
                      isLoss
                        ? "bg-red-50 text-red-700"
                        : isTight
                        ? "bg-amber-50 text-amber-800"
                        : "bg-emerald-50 text-emerald-800"
                    }`}
                  >
                    <dt className="font-semibold">
                      {isLoss ? "Net Loss" : "Net Business Profit"}
                    </dt>
                    <dd className="font-mono-num text-sm font-bold">
                      {formatSignedCurrency(costs.netProfit)}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Deposit Split */}
              <div className="mt-4 grid grid-cols-2 divide-x divide-black/[0.07] rounded-xl border border-black/[0.07] bg-[#F7F6F3] py-2.5 text-center">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#66655F]">
                    {recipe.depositPct}% Retainer
                  </p>
                  <p className="font-mono-num mt-0.5 text-sm font-bold text-[#111110]">
                    {formatCurrency(costs.depositAmount)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#66655F]">
                    At Pickup
                  </p>
                  <p className="font-mono-num mt-0.5 text-sm font-bold text-[#111110]">
                    {formatCurrency(costs.balanceDue)}
                  </p>
                </div>
              </div>

              {/* Primary CTA Stack */}
              <div className="mt-5 space-y-2">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#111110] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#2A2A28]"
                >
                  <Download className="h-4 w-4" />
                  Download Client PDF Quote
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyScript(dmScripts[0].id, dmScripts[0].body, false)
                    }
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-black/[0.09] bg-white px-3 py-2 text-xs font-semibold text-[#111110] transition hover:border-[#111110]"
                  >
                    {copiedId === dmScripts[0].id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copied DM
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy DM
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("quote");
                      workbenchRef.current?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-black/[0.09] bg-white px-3 py-2 text-xs font-semibold text-[#111110] transition hover:border-[#111110]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Customize PDF
                  </button>
                </div>
              </div>

              {!license.active && (
                <button
                  type="button"
                  onClick={() => {
                    setUpgradeReason(null);
                    setUpgradeOpen(true);
                  }}
                  className="mt-4 flex w-full items-center justify-between rounded-xl border border-black/[0.08] bg-[#F7F6F3] px-3.5 py-2.5 text-left transition hover:border-[#111110]"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#111110]">
                      White-label PDFs + your logo
                    </p>
                    <p className="text-[11px] text-[#66655F]">
                      Founders Lifetime Pass · $24 once
                    </p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#111110]" />
                </button>
              )}
            </div>
          </div>
        </aside>
      </main>

      {/* Mobile Sticky Bottom Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-black/[0.08] bg-white/95 px-4 py-3 shadow-lg backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#66655F]">
              {pricingMode === "check" ? "Checking Price" : "Suggested"} ·{" "}
              <span
                className={
                  isLoss
                    ? "text-red-600"
                    : isTight
                    ? "text-amber-700"
                    : "text-emerald-700"
                }
              >
                {formatCurrency(Math.max(0, costs.effectiveHourlyWage))}/hr
              </span>
            </p>
            <div className="flex items-baseline gap-2">
              <span className="font-mono-num text-lg font-bold text-[#111110]">
                {formatCurrency(costs.grandTotal)}
              </span>
              <span
                className={`font-mono-num text-xs font-semibold ${
                  isLoss
                    ? "text-red-600"
                    : isTight
                    ? "text-amber-700"
                    : "text-emerald-700"
                }`}
              >
                {isLoss
                  ? `${formatSignedCurrency(costs.netProfit)} loss`
                  : `${formatSignedCurrency(costs.netProfit)} profit`}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => switchToCheckMode(undefined, true)}
              className="rounded-lg border border-black/[0.1] bg-[#F7F6F3] px-2.5 py-2 text-xs font-semibold text-[#111110]"
            >
              Check $
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#111110] px-3.5 py-2 text-xs font-semibold text-white"
            >
              <Download className="h-3.5 w-3.5" />
              PDF
            </button>
          </div>
        </div>
      </div>

      {/* Minimal Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#111110] px-4 py-2 text-xs font-medium text-white shadow-xl lg:bottom-6">
          {toast}
        </div>
      )}

      {/* Drawers & Modals */}
      <SavedRecipesDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        recipes={savedRecipes}
        currentRecipeId={recipe.id}
        isPro={license.active}
        onLoadRecipe={(loaded) => {
          setRecipe(loaded);
          if (loaded.customSellingPrice) {
            setPricingMode("check");
            setCustomPriceDraft(String(loaded.customSellingPrice));
          } else {
            setPricingMode("suggested");
            setCustomPriceDraft("");
          }
          showToast(`Loaded "${loaded.name}"`);
        }}
        onDeleteRecipe={handleDeleteSavedRecipe}
        onSaveCurrent={handleSaveCurrentRecipe}
        onImportRecipes={handleImportRecipes}
        onRequestUpgrade={requestProUpgrade}
      />

      <UpgradeModal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        license={license}
        onActivate={handleActivateLicense}
        onDeactivate={handleDeactivateLicense}
        triggerReason={upgradeReason}
      />
    </div>
  );
}
