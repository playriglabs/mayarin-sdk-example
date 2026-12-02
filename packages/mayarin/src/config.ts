/** Everything the kit needs from the environment. Apps read it via `astro:env` and pass it in. */
export interface MayarinEnv {
  /** Missing key: demo mode, hosted checkout falls back to a local simulated payment page. */
  secretKey?: string;
  apiUrl: string;
  webhookSecret?: string;
  /** Public origin of the app, for absolute image URLs on the hosted checkout. */
  siteUrl: string;
  merchant: { id: string; name: string; city: string; countryCode: string };
}

export const isTestnetUrl = (apiUrl: string) => apiUrl.includes("testnet");

/** Mayarin rejects non-public image URLs (e.g. localhost) with "Invalid URL", so skip them in local dev. */
export function publicImageUrl(path: string | undefined, siteUrl: string): string | undefined {
  if (!path) return undefined;
  const { hostname, href } = new URL(path, siteUrl);
  return /^(localhost|127\.|10\.|192\.168\.|\[?::1)/.test(hostname) || hostname.endsWith(".local") ? undefined : href;
}

/** Raw `astro:env/server` values of one app; names carry the app prefix (see @repo/astro-preset). */
export type RawCommerceEnv = Readonly<Record<string, unknown>>;

/**
 * Build the kit's env from `<PREFIX>_MAYARIN_*`, `<PREFIX>_SITE_URL` and Netlify's `URL`,
 * with per-app defaults for merchant and dev origin.
 */
export const mayarinEnvFrom = (
  raw: RawCommerceEnv,
  prefix: string,
  defaults: { merchantId: string; merchantName: string; devUrl: string },
): MayarinEnv => {
  const read = (name: string) => {
    const value = raw[`${prefix}_${name}`];
    return typeof value === "string" && value !== "" ? value : undefined;
  };
  return {
    secretKey: read("MAYARIN_SECRET_KEY"),
    apiUrl: read("MAYARIN_API_URL") ?? "https://api.mayarin.xyz",
    webhookSecret: read("MAYARIN_WEBHOOK_SECRET"),
    siteUrl: read("SITE_URL") ?? (typeof raw.URL === "string" && raw.URL ? raw.URL : defaults.devUrl),
    merchant: {
      id: read("MAYARIN_MERCHANT_ID") ?? defaults.merchantId,
      name: read("MAYARIN_MERCHANT_NAME") ?? defaults.merchantName,
      city: read("MAYARIN_MERCHANT_CITY") ?? "Jakarta",
      countryCode: read("MAYARIN_MERCHANT_COUNTRY") ?? "ID",
    },
  };
};

/** `<PREFIX>_ORDER_STORE`, defaulting to auto. */
export const storeKindFrom = (raw: RawCommerceEnv, prefix: string): "file" | "blobs" | "auto" => {
  const value = raw[`${prefix}_ORDER_STORE`];
  return value === "file" || value === "blobs" ? value : "auto";
};
