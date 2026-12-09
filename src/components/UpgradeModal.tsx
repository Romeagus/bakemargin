"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  KeyRound,
  ShieldCheck,
  X,
} from "lucide-react";
import type { ProLicenseState } from "@/lib/types";

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
  license: ProLicenseState;
  onActivate: (next: ProLicenseState) => void;
  onDeactivate: () => void;
  triggerReason?: string | null;
}

const PRO_BENEFITS = [
  {
    title: "White-label PDF quotes (no BakeMargin footer)",
    desc: "Upload your logo, choose your accent color, and export clean client-ready PDFs.",
  },
  {
    title: "Unlimited saved recipes + JSON backup",
    desc: "Store your entire cake, cookie, cupcake, and sourdough catalog locally and export anytime.",
  },
  {
    title: "1-click Cake Pan & Batch Scaler",
    desc: 'Resize 6" → 8", 8" → 10", double or half batches with automatic cost and labor scaling.',
  },
  {
    title: "All Client DM & Price-Objection Scripts",
    desc: "Retainer follow-ups and confident responses to price shoppers ready to paste.",
  },
];

export function UpgradeModal({
  open,
  onClose,
  license,
  onActivate,
  onDeactivate,
  triggerReason,
}: UpgradeModalProps) {
  const [keyInput, setKeyInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!open) return null;

  const checkoutUrl = process.env.NEXT_PUBLIC_CHECKOUT_URL?.trim() || "";

  async function handleValidate(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = keyInput.trim();
    if (!cleaned) {
      setError("Paste the license key from your purchase email.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/license/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ licenseKey: cleaned }),
      });

      const data = (await res.json()) as {
        valid?: boolean;
        message?: string;
        customerEmail?: string | null;
        provider?: string | null;
      };

      if (!res.ok || !data.valid) {
        setError(data.message || "Could not verify that license key.");
        return;
      }

      onActivate({
        active: true,
        licenseKey: cleaned,
        activatedAt: new Date().toISOString(),
        customerEmail: data.customerEmail ?? null,
        provider: data.provider ?? null,
      });
      setSuccessMsg(data.message || "BakeMargin Pro unlocked.");
      setKeyInput("");
    } catch {
      setError("Network error while checking license. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111110]/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-modal-title"
    >
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-black/[0.09] bg-white shadow-2xl">
        {/* Editorial studio visual header strip */}
        <div className="relative h-28 w-full overflow-hidden bg-[#EFECE6]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/cake.jpg"
            alt="Minimalist buttercream cake in sunlight"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
          <div className="absolute bottom-3 left-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-300">
              Founders Lifetime Pass · No Subscription
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upgrade modal"
            className="absolute right-3.5 top-3.5 rounded-full bg-white/85 p-1.5 text-[#111110] backdrop-blur-sm transition hover:bg-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 sm:p-7">
          <h2
            id="upgrade-modal-title"
            className="font-editorial text-3xl leading-tight text-[#111110]"
          >
            {license.active
              ? "BakeMargin Pro is active"
              : "Upgrade once. Own it forever."}
          </h2>

          {triggerReason && !license.active && (
            <p className="mt-3 rounded-lg border border-[#E6E4DF] bg-[#F8F8F7] px-3 py-2 text-xs text-[#111110]">
              {triggerReason}
            </p>
          )}

          {license.active ? (
            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                <div className="text-sm">
                  <p className="font-semibold text-emerald-950">
                    All Pro features unlocked
                  </p>
                  <p className="mt-1 text-xs text-emerald-900">
                    White-label PDFs, custom logo, unlimited saved recipes, pan scaling, and all DM scripts are active in this browser.
                  </p>
                  {license.customerEmail && (
                    <p className="mt-2 text-xs text-emerald-800">
                      Licensed to <span className="font-semibold">{license.customerEmail}</span>
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="rounded-lg bg-[#111110] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#2A2A28]"
                    >
                      Continue
                    </button>
                    <button
                      type="button"
                      onClick={onDeactivate}
                      className="rounded-lg border border-[#E6E4DF] bg-white px-3 py-2 text-xs font-medium text-[#6A6964] hover:text-[#111110]"
                    >
                      Deactivate device
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-5 rounded-xl border border-[#E6E4DF] bg-[#F8F8F7] p-5">
                <div className="flex items-baseline justify-between gap-2 border-b border-[#E6E4DF] pb-4">
                  <div>
                    <p className="text-sm font-semibold text-[#111110]">
                      BakeMargin Pro
                    </p>
                    <p className="text-xs text-[#6A6964]">
                      One-time payment · pays for itself on 1 order
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono-num mr-2 text-xs text-[#8A8982] line-through">
                      $49
                    </span>
                    <span className="font-mono-num text-3xl font-bold text-[#111110]">
                      $24
                    </span>
                    <span className="ml-1 text-xs text-[#6A6964]">once</span>
                  </div>
                </div>

                <ul className="mt-4 space-y-3">
                  {PRO_BENEFITS.map((item) => (
                    <li key={item.title} className="flex items-start gap-2.5 text-xs">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                        <Check className="h-3 w-3 stroke-[2.5]" />
                      </span>
                      <div>
                        <p className="font-semibold text-[#111110]">{item.title}</p>
                        <p className="text-[#6A6964]">{item.desc}</p>
                      </div>
                    </li>
                  ))}
                </ul>

                {checkoutUrl ? (
                  <a
                    href={checkoutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#111110] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#2A2A28]"
                  >
                    Get Founders Pass — $24 Once
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                ) : (
                  <div className="mt-5 rounded-lg border border-dashed border-[#D4D2CC] bg-white p-3 text-center text-xs text-[#6A6964]">
                    Set <code className="rounded bg-[#F2F1EE] px-1 py-0.5 text-[11px]">NEXT_PUBLIC_CHECKOUT_URL</code> to enable live $24 Polar / Creem / Gumroad checkout.
                  </div>
                )}

                <p className="mt-2.5 text-center text-[11px] text-[#6A6964]">
                  Instant license key by email · 14-day refund guarantee
                </p>
              </div>

              <form onSubmit={handleValidate} className="mt-4">
                <label
                  htmlFor="license-key-input"
                  className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6A6964]"
                >
                  <KeyRound className="h-3.5 w-3.5 text-[#111110]" />
                  Already have a License Key?
                </label>

                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="license-key-input"
                    type="text"
                    value={keyInput}
                    onChange={(e) => setKeyInput(e.target.value)}
                    placeholder="BMPRO-XXXX-XXXX-XXXX"
                    className="font-mono-num w-full flex-1 rounded-lg border border-[#E6E4DF] bg-[#F8F8F7] px-3 py-2 text-xs text-[#111110] placeholder:text-[#8A8982] focus:border-[#111110] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="rounded-lg bg-[#111110] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#2A2A28] disabled:opacity-60"
                  >
                    {loading ? "Checking..." : "Activate"}
                  </button>
                </div>

                {error && (
                  <p className="mt-2 text-xs font-medium text-red-600">{error}</p>
                )}
                {successMsg && (
                  <p className="mt-2 text-xs font-medium text-emerald-700">
                    {successMsg}
                  </p>
                )}
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
