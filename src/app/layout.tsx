import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://bakemargin.vercel.app"
).replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "BakeMargin — Bakery Costing & Client PDF Quote Studio",
    template: "%s | BakeMargin",
  },
  description:
    "Recipe costing calculator and client PDF quote generator for US home bakers & cottage food studios. Exact US unit conversions, labor, overhead, real profit check, and 50% retainer PDFs.",
  keywords: [
    "bakery pricing calculator",
    "cake pricing calculator",
    "home bakery cost calculator",
    "cookie pricing calculator",
    "cottage food pricing",
    "bakery quote pdf generator",
    "recipe cost calculator US cups",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "BakeMargin",
    title: "BakeMargin — Bakery Costing & Client PDF Quote Studio",
    description:
      "Stop undercharging for custom cakes, cookies, and cupcakes. Calculate true recipe costs in US cups/oz/lb and download clean client PDF quotes in 60 seconds.",
  },
  twitter: {
    card: "summary_large_image",
    title: "BakeMargin — Bakery Costing & Client PDF Quote Studio",
    description:
      "Check whether you are making profit or losing money on every custom order — and export a crisp client PDF quote in seconds.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#F8F8F7] text-[#111110] antialiased">
        {children}

        <footer className="border-t border-[#E6E4DF] bg-white pb-24 lg:pb-10">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              <div className="sm:col-span-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#111110] text-xs font-bold text-white">
                    B
                  </span>
                  <p className="text-sm font-semibold tracking-tight text-[#111110]">
                    BakeMargin
                  </p>
                </div>
                <p className="mt-2.5 max-w-sm text-xs leading-relaxed text-[#6A6964]">
                  Local-first recipe costing and client quote studio built for
                  independent US home bakers and cottage food businesses. Zero
                  signup, zero cloud lock-in.
                </p>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#111110]">
                  Calculators
                </p>
                <ul className="mt-3 space-y-2 text-xs text-[#6A6964]">
                  <li>
                    <Link href="/cake-pricing-calculator" className="transition hover:text-[#111110]">
                      Custom Cake Pricing
                    </Link>
                  </li>
                  <li>
                    <Link href="/cookie-pricing-calculator" className="transition hover:text-[#111110]">
                      Sugar Cookie Pricing
                    </Link>
                  </li>
                  <li>
                    <Link href="/cupcake-pricing-calculator" className="transition hover:text-[#111110]">
                      Cupcake Pricing
                    </Link>
                  </li>
                  <li>
                    <Link href="/bakery-cost-calculator" className="transition hover:text-[#111110]">
                      Sourdough &amp; Cottage Food
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#111110]">
                  Legal
                </p>
                <ul className="mt-3 space-y-2 text-xs text-[#6A6964]">
                  <li>
                    <Link href="/legal#terms" className="transition hover:text-[#111110]">
                      Terms of Service
                    </Link>
                  </li>
                  <li>
                    <Link href="/legal#privacy" className="transition hover:text-[#111110]">
                      Privacy Policy
                    </Link>
                  </li>
                  <li>
                    <Link href="/legal#refunds" className="transition hover:text-[#111110]">
                      14-Day Refund Policy
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EFEA] pt-6 text-xs text-[#6A6964]">
              <span>&copy; {new Date().getFullYear()} BakeMargin</span>
              <span>Pricing &amp; quote software for home bakers</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
