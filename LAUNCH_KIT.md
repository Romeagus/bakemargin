# BakeMargin — Launch & 10-Day Inbound Distribution Kit

## 1. Go-Live Checklist (30 minutes)

### A. Push to GitHub & Deploy on Vercel (USD 0)
```powershell
cd C:\Users\magal\.gemini\antigravity\scratch\bakemargin
git init
git add .
git commit -m "feat: BakeMargin v1 MVP (costing engine, PDF quote studio, Pro license API, SEO pages)"
# Create a new repo named "bakemargin" on GitHub, then:
git branch -M main
git remote add origin https://github.com/<your-username>/bakemargin.git
git push -u origin main
```
Then in **Vercel**:
1. Import the `bakemargin` repo.
2. Name the project `bakemargin` so your free URL is `https://bakemargin.vercel.app`.
3. Add Environment Variables (below) and deploy.
4. Submit `https://bakemargin.vercel.app/sitemap.xml` in **Google Search Console** on Day 1.

### B. Connect Payments ($24 Founders Pass)
Create a one-time **$24 USD** product: **"BakeMargin Pro — Founders Lifetime Pass"** with **License Keys** enabled (prefix `BMPRO-`).

Set these env vars in Vercel:
- `NEXT_PUBLIC_SITE_URL=https://bakemargin.vercel.app`
- `NEXT_PUBLIC_CHECKOUT_URL=<your-live-checkout-link>`
- `LICENSE_PROVIDER=polar` *(or `creem` or `gumroad`)*
- `POLAR_ORGANIZATION_ID=<your-polar-org-uuid>` *(or `CREEM_API_KEY` / `GUMROAD_PRODUCT_ID`)*

---

## 2. Pinterest Pins (5 High-Intent US Pins — No Face, No Voice)

Design simple 1000×1500 Canva/Figma graphics using warm cream `#FAF7F2` + terracotta `#C45D35` + a clean screenshot of the BakeMargin Reality Check card & PDF quote.

1. **Pin 1 -> `/cake-pricing-calculator`**
   - **Title:** Free Custom Cake Pricing Calculator for Home Bakers (2026 US Prices)
   - **Overlay Hook:** "Charging $75 for an 8-inch 3-layer cake? You're making $11.24/hr."
2. **Pin 2 -> `/cookie-pricing-calculator`**
   - **Title:** How Much to Charge Per Dozen for Decorated Sugar Cookies (Free Calculator)
   - **Overlay Hook:** "Stop Pricing Royal Icing Cookies at 3× Ingredients"
3. **Pin 3 -> `/`**
   - **Title:** Free Home Bakery PDF Quote Generator (With 50% Deposit + Cottage Food Notice)
   - **Overlay Hook:** "Send Clean Client Cake Quotes in 60 Seconds — No Signup"
4. **Pin 4 -> `/cupcake-pricing-calculator`**
   - **Title:** Cupcake Pricing Calculator Per Dozen — Boxes, Liners & Buttercream Included
   - **Overlay Hook:** "What 2 Dozen Gourmet Cupcakes Actually Cost to Bake"
5. **Pin 5 -> `/bakery-cost-calculator`**
   - **Title:** Free Sourdough Micro-Bakery Cost Calculator (5 lb Bags to Grams)
   - **Overlay Hook:** "Convert 5 lb Bread Flour Bags Straight to Grams & Profit Per Loaf"

---

## 3. Faceless Reels / TikTok / Shorts Scripts (15–22 sec screen recordings, trending lo-fi audio + text captions)

### Reel 1 — The $75 Cake Reality Check (Highest Viral Potential)
- **0–3s (Hook text on screen recording):** "What you ACTUALLY make per hour charging $75 for an 8-inch custom cake..."
- **3–10s (Screen scrolls through Butter, Cake Drum, Tall Box, 3.5 hrs labor):** "Ingredients: $20.28. Cake drum + tall box: $4.20. Utilities (10%): $11.20."
- **10–15s (Type `75` into Reality Check box -> Red Alert flashes):** "Real hourly take-home: **$11.24/hr** (and -$48 business loss)."
- **15–20s (Click Reset -> Suggested Price `$189.50` + click Download PDF Quote):** "Calculated + client PDF quote ready in 60 seconds. Free link in bio (`bakemargin.vercel.app`)."

### Reel 2 — The 3× Ingredients Myth on Royal Icing Cookies
- **Hook:** "Why 'ingredients × 3' destroys custom cookiers."
- **Visual:** Load Sugar Cookies preset -> ingredients are only `$11.68` (3× = `$35` for 2 dozen!!), then highlight `3.0 hrs` decorating + boxes + cello bags -> true price `$156` (`$78/doz`).
- **CTA:** "Free cookie pricing calculator — link in bio."

### Reel 3 — From Messy Text Quote to Boutique PDF in 10 Seconds
- **Hook:** "Stop texting '$140 total' in Instagram DMs."
- **Visual:** Fill Client Name + Event Date -> click **Download Client PDF Quote** -> open crisp PDF showing 50% retainer due now + Cottage Food Allergen Notice -> click **Copy DM Quote**.
- **CTA:** "Free, no signup — try it on your next order."

---

## 4. Product Hunt & Reddit Positioning (Value-First, Zero Spam)
- **Subreddits to monitor & contribute helpfully:** `r/Baking`, `r/cakedecorating`, `r/cookiedecorating`, `r/CottageFood`, `r/sourdough`, `r/SideProject` (check each sub's self-promo rules before linking; answer pricing questions first, share tool only where allowed or on promo days).
- **Product Hunt Tagline:** *Free recipe costing & client PDF quote studio for home bakers*
