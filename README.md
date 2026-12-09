# BakeMargin — Home Bakery Pricing & Client PDF Quote Calculator

Local-first Micro-SaaS built for US Home Bakers & Cottage Food businesses. Zero database cost, zero auth friction, instant vector PDF client quotes, and $24 one-time Founders Pass monetization via License Keys.

## Features
- **US Grocery Pantry Database (33+ items)** with real baking densities for automatic `cup` / `tbsp` / `tsp` <-> `lb` / `oz` / `stick` / `g` conversion.
- **4 Preloaded Presets + SEO Landing Routes:**
  - `/` — All-in-One Home Bakery Pricing Calculator
  - `/cake-pricing-calculator` — 8" 3-Layer Custom Celebration Cake
  - `/cookie-pricing-calculator` — 2 Dozen Decorated Royal Icing Sugar Cookies
  - `/cupcake-pricing-calculator` — 24 Gourmet Swirl Cupcakes
  - `/bakery-cost-calculator` — Artisan Sourdough & Cottage Food Batch
- **Reality Check Engine:** Test any custom selling price to immediately see true net profit and effective hourly take-home pay.
- **Client PDF Quote Studio (`jsPDF`):** US-Letter vector PDF quotes with 50% retainer calculation, balance due, cottage food & allergen notice, and cancellation policy. Free version includes a clickable viral footer; Pro removes watermark and adds custom bakery logo + brand colors.
- **Pro License Key Validation (`/api/license/validate`):** Ready for **Polar.sh**, **Creem.io**, or **Gumroad**.

## Local Development
```bash
npm install
cp .env.example .env.local
npm run dev
```

## Connecting Payments ($24 Founders Pass)
1. Create a one-time **$24 USD** product with **License Keys** enabled on **Polar.sh** (or **Creem.io** / **Gumroad**).
2. Add these Environment Variables in **Vercel -> Project Settings -> Environment Variables**:
   - `NEXT_PUBLIC_SITE_URL=https://bakemargin.vercel.app`
   - `NEXT_PUBLIC_CHECKOUT_URL=<your-checkout-link>`
   - `LICENSE_PROVIDER=polar` (or `creem` or `gumroad`)
   - For Polar: `POLAR_ORGANIZATION_ID=<your-polar-org-uuid>`
   - For Creem: `CREEM_API_KEY=<your-creem-api-key>`
   - For Gumroad: `GUMROAD_PRODUCT_ID=<your-gumroad-product-id>`
3. Redeploy on Vercel.
