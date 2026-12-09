"use client";

import { useRef } from "react";
import {
  Bookmark,
  Download,
  Lock,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { calculateRecipeCosts } from "@/lib/calculator";
import { FREE_RECIPE_LIMIT } from "@/lib/storage";
import type { Recipe } from "@/lib/types";
import { formatCurrency, formatSignedCurrency } from "@/lib/units";

interface SavedRecipesDrawerProps {
  open: boolean;
  onClose: () => void;
  recipes: Recipe[];
  currentRecipeId: string;
  isPro: boolean;
  onLoadRecipe: (recipe: Recipe) => void;
  onDeleteRecipe: (id: string) => void;
  onSaveCurrent: () => void;
  onImportRecipes: (imported: Recipe[]) => void;
  onRequestUpgrade: (reason: string) => void;
}

export function SavedRecipesDrawer({
  open,
  onClose,
  recipes,
  currentRecipeId,
  isPro,
  onLoadRecipe,
  onDeleteRecipe,
  onSaveCurrent,
  onImportRecipes,
  onRequestUpgrade,
}: SavedRecipesDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const atFreeLimit = !isPro && recipes.length >= FREE_RECIPE_LIMIT;

  function handleExportJson() {
    if (!isPro) {
      onRequestUpgrade(
        "Exporting & importing JSON recipe backups is included in BakeMargin Pro ($24 once)."
      );
      return;
    }
    const blob = new Blob([JSON.stringify(recipes, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bakemargin-recipes-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          onImportRecipes(parsed as Recipe[]);
        }
      } catch {
        // Ignore invalid JSON
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111110]/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Saved recipes drawer"
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#E6E4DF] bg-[#F8F8F7] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E6E4DF] bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Bookmark className="h-4 w-4 text-[#111110]" />
            <div>
              <h2 className="text-sm font-bold text-[#111110]">Saved Recipes</h2>
              <p className="text-xs text-[#6A6964]">
                {isPro
                  ? `${recipes.length} saved · Pro Unlimited`
                  : `${recipes.length} of ${FREE_RECIPE_LIMIT} free slots`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-[#6A6964] hover:bg-[#F2F1EE] hover:text-[#111110]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-[#E6E4DF] bg-white px-5 py-3">
          <button
            type="button"
            onClick={onSaveCurrent}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#111110] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#2A2A28]"
          >
            <Plus className="h-3.5 w-3.5" />
            Save Current Recipe
          </button>
          {atFreeLimit && (
            <button
              type="button"
              onClick={() =>
                onRequestUpgrade(
                  `You've reached the ${FREE_RECIPE_LIMIT}-recipe free limit. Unlock unlimited recipes + JSON backups for $24 once.`
                )
              }
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E6E4DF] bg-[#F8F8F7] px-3 py-1.5 text-xs font-semibold text-[#111110] transition hover:border-[#111110]"
            >
              <Lock className="h-3 w-3" />
              Unlock Unlimited Recipes · $24 Once
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {recipes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D4D2CC] bg-white p-6 text-center">
              <p className="text-xs font-semibold text-[#111110]">No saved recipes yet</p>
              <p className="mt-1 text-xs text-[#6A6964]">
                Save your cakes, cookie sets, or bread formulas here to re-quote clients in seconds.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recipes.map((r) => {
                const summary = calculateRecipeCosts(r);
                const isActive = r.id === currentRecipeId;
                const losing = summary.netProfit < -0.005;
                return (
                  <div
                    key={r.id}
                    className={`rounded-xl border p-3.5 transition ${
                      isActive
                        ? "border-[#111110] bg-white"
                        : "border-[#E6E4DF] bg-white hover:border-[#111110]/40"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#111110]">{r.name}</p>
                        <p className="mt-0.5 text-[11px] text-[#6A6964]">
                          {r.yieldCount} {r.yieldLabel} · {r.ingredients.length} items
                        </p>
                      </div>
                      <p className="font-mono-num text-sm font-bold text-[#111110]">
                        {formatCurrency(summary.activePrice)}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-[#F0EFEA] pt-2.5 text-xs">
                      <span
                        className={`font-mono-num font-semibold ${
                          losing ? "text-red-600" : "text-emerald-700"
                        }`}
                      >
                        {losing ? "Loss " : "Profit "}
                        {formatSignedCurrency(summary.netProfit)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onLoadRecipe(r);
                            onClose();
                          }}
                          className="rounded-md bg-[#F2F1EE] px-2.5 py-1 text-xs font-semibold text-[#111110] hover:bg-[#E6E4DF]"
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRecipe(r.id)}
                          aria-label={`Delete ${r.name}`}
                          className="rounded-md p-1 text-[#8A8982] hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-[#E6E4DF] bg-white px-5 py-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6A6964]">
            Local Backup (Pro)
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-[#E6E4DF] bg-[#F8F8F7] px-3 py-2 text-xs font-semibold text-[#111110] transition hover:border-[#111110] hover:bg-white"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => {
                if (!isPro) {
                  onRequestUpgrade(
                    "Importing JSON recipe backups is included in BakeMargin Pro ($24 once)."
                  );
                  return;
                }
                fileInputRef.current?.click();
              }}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-[#E6E4DF] bg-[#F8F8F7] px-3 py-2 text-xs font-semibold text-[#111110] transition hover:border-[#111110] hover:bg-white"
            >
              <Upload className="h-3.5 w-3.5" />
              Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
