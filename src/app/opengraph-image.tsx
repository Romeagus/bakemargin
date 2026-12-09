import { ImageResponse } from "next/og";

export const alt = "BakeMargin — Bakery Costing & Client PDF Quote Studio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#111110",
          padding: "56px 64px",
          fontFamily: "system-ui, -apple-system, sans-serif",
          color: "#FFFFFF",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                backgroundColor: "#FFFFFF",
                color: "#111110",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                fontWeight: 800,
              }}
            >
              B
            </div>
            <span style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em" }}>
              BakeMargin
            </span>
          </div>
          <div
            style={{
              backgroundColor: "rgba(16, 185, 129, 0.16)",
              border: "1px solid rgba(16, 185, 129, 0.4)",
              color: "#34D399",
              padding: "8px 18px",
              borderRadius: "999px",
              fontSize: "18px",
              fontWeight: 600,
            }}
          >
            Free · No Signup
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px", maxWidth: "960px" }}>
          <div
            style={{
              fontSize: "60px",
              fontWeight: 700,
              lineHeight: 1.06,
              letterSpacing: "-0.03em",
            }}
          >
            Know your true profit on every cake &amp; cookie order.
          </div>
          <div
            style={{
              fontSize: "24px",
              color: "#A1A1AA",
              lineHeight: 1.4,
            }}
          >
            US cups-to-lb recipe costing · Reality Check hourly wage · Instant client PDF quotes
          </div>
        </div>

        <div style={{ display: "flex", gap: "18px" }}>
          {[
            { label: '8" Custom Cake', val: "$189.50", note: "+$66.32 net profit", color: "#34D399" },
            { label: "Charging $75?", val: "-$48.18", note: "Only $11.24/hr real pay", color: "#F87171" },
            { label: "Client PDF Quote", val: "60 sec", note: "50% retainer + allergen notice", color: "#FFFFFF" },
          ].map((card) => (
            <div
              key={card.label}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                backgroundColor: "#1C1C1A",
                border: "1px solid #2E2E2B",
                borderRadius: "16px",
                padding: "20px 24px",
              }}
            >
              <span style={{ fontSize: "16px", color: "#A1A1AA", fontWeight: 500 }}>
                {card.label}
              </span>
              <span
                style={{
                  fontSize: "34px",
                  color: card.color,
                  fontWeight: 700,
                  marginTop: "6px",
                }}
              >
                {card.val}
              </span>
              <span style={{ fontSize: "15px", color: "#D4D4D8", marginTop: "4px" }}>
                {card.note}
              </span>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
