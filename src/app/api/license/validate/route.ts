import { NextResponse } from "next/server";

interface ValidateRequestBody {
  licenseKey?: string;
}

type Provider = "polar" | "creem" | "gumroad";

async function validateWithPolar(licenseKey: string) {
  const organizationId = process.env.POLAR_ORGANIZATION_ID?.trim();
  if (!organizationId) {
    return {
      ok: false,
      status: 503,
      message:
        "Polar license validation is not configured yet (missing POLAR_ORGANIZATION_ID). Add your Polar Organization ID in environment variables.",
    };
  }

  const res = await fetch(
    "https://api.polar.sh/v1/customer-portal/license-keys/validate",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        key: licenseKey,
        organization_id: organizationId,
      }),
      cache: "no-store",
    }
  );

  if (!res.ok) {
    const detail = await res.json().catch(() => null);
    return {
      ok: false,
      status: 400,
      message:
        (detail && typeof detail.detail === "string" && detail.detail) ||
        "That license key was not found or is inactive. Double-check your receipt email.",
    };
  }

  const data = (await res.json()) as {
    status?: string;
    customer?: { email?: string };
  };

  if (data.status && data.status !== "granted") {
    return {
      ok: false,
      status: 400,
      message: `This license key is currently "${data.status}". Contact support if you believe this is an error.`,
    };
  }

  return {
    ok: true,
    status: 200,
    customerEmail: data.customer?.email ?? null,
    provider: "polar",
  };
}

async function validateWithCreem(licenseKey: string) {
  const apiKey = process.env.CREEM_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      message:
        "Creem license validation is not configured yet (missing CREEM_API_KEY).",
    };
  }

  const isTest = licenseKey.startsWith("creem_test_");
  const baseUrl = isTest
    ? "https://test-api.creem.io/v1/licenses/activate"
    : "https://api.creem.io/v1/licenses/activate";

  const res = await fetch(baseUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify({
      key: licenseKey,
      instance_name: "BakeMargin Web",
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    return {
      ok: false,
      status: 400,
      message: "Invalid or inactive Creem license key. Check your receipt email.",
    };
  }

  const data = (await res.json()) as { status?: string };
  if (data.status && data.status !== "active") {
    return {
      ok: false,
      status: 400,
      message: `This license key status is "${data.status}".`,
    };
  }

  return {
    ok: true,
    status: 200,
    customerEmail: null,
    provider: "creem",
  };
}

async function validateWithGumroad(licenseKey: string) {
  const productId = process.env.GUMROAD_PRODUCT_ID?.trim();
  if (!productId) {
    return {
      ok: false,
      status: 503,
      message:
        "Gumroad license validation is not configured yet (missing GUMROAD_PRODUCT_ID).",
    };
  }

  const params = new URLSearchParams({
    product_id: productId,
    license_key: licenseKey,
    increment_uses_count: "false",
  });

  const res = await fetch("https://api.gumroad.com/v2/licenses/verify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
    cache: "no-store",
  });

  const data = (await res.json().catch(() => null)) as {
    success?: boolean;
    purchase?: { email?: string; refunded?: boolean; chargebacked?: boolean };
    message?: string;
  } | null;

  if (!res.ok || !data?.success) {
    return {
      ok: false,
      status: 400,
      message: data?.message || "License key not recognized. Check your Gumroad receipt.",
    };
  }

  if (data.purchase?.refunded || data.purchase?.chargebacked) {
    return {
      ok: false,
      status: 400,
      message: "This purchase was refunded and the license key is no longer active.",
    };
  }

  return {
    ok: true,
    status: 200,
    customerEmail: data.purchase?.email ?? null,
    provider: "gumroad",
  };
}

export async function POST(request: Request) {
  let body: ValidateRequestBody;
  try {
    body = (await request.json()) as ValidateRequestBody;
  } catch {
    return NextResponse.json(
      { valid: false, message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const licenseKey = (body.licenseKey ?? "").trim();
  if (licenseKey.length < 6 || licenseKey.length > 128) {
    return NextResponse.json(
      { valid: false, message: "Please enter a valid license key from your purchase email." },
      { status: 400 }
    );
  }

  // Optional owner/staging test key configured in environment variables
  const devTestKey = process.env.DEV_TEST_LICENSE_KEY?.trim();
  if (devTestKey && licenseKey === devTestKey) {
    return NextResponse.json({
      valid: true,
      tier: "pro",
      provider: "owner-test",
      customerEmail: "founder@bakemargin.app",
      message: "BakeMargin Pro activated!",
    });
  }

  const provider = ((process.env.LICENSE_PROVIDER || "polar").toLowerCase() as Provider);

  try {
    let result;
    if (provider === "creem") {
      result = await validateWithCreem(licenseKey);
    } else if (provider === "gumroad") {
      result = await validateWithGumroad(licenseKey);
    } else {
      result = await validateWithPolar(licenseKey);
    }

    if (!result.ok) {
      return NextResponse.json(
        { valid: false, message: result.message },
        { status: result.status }
      );
    }

    return NextResponse.json({
      valid: true,
      tier: "pro",
      provider: result.provider,
      customerEmail: result.customerEmail,
      message: "Welcome to BakeMargin Pro! Unlimited recipes & white-label PDFs unlocked.",
    });
  } catch {
    return NextResponse.json(
      {
        valid: false,
        message: "Could not reach the license server right now. Please try again in a moment.",
      },
      { status: 502 }
    );
  }
}
