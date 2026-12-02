import { defineEnvVars } from "@sveltejs/kit/env";

/** Optional string: empty counts as unset. */
const optional = (description: string) => ({
  description,
  schema: (value: string | undefined) => value || undefined,
});

/**
 * BABYMOY's own environment (apps/babymoy/.env). Every name carries the BABYMOY_ prefix,
 * read at runtime from `$app/env/private`, never inlined into the bundle.
 */
export const variables = defineEnvVars({
  BABYMOY_MAYARIN_SECRET_KEY: optional("Mayarin secret key. Empty: demo mode with a simulated payment page."),
  BABYMOY_MAYARIN_API_URL: optional("Mayarin API origin. Default https://api.mayarin.xyz"),
  BABYMOY_MAYARIN_WEBHOOK_SECRET: optional("Signing secret of the Mayarin webhook."),
  BABYMOY_MAYARIN_MERCHANT_ID: optional("Merchant id on the payment intent."),
  BABYMOY_MAYARIN_MERCHANT_NAME: optional("Merchant name. Default BABYMOY"),
  BABYMOY_MAYARIN_MERCHANT_CITY: optional("Merchant city. Default Singapore"),
  BABYMOY_MAYARIN_MERCHANT_COUNTRY: optional("Merchant country code. Default SG"),
  BABYMOY_SITE_URL: optional("Public origin, for product images on the hosted checkout. Netlify falls back to URL."),
  BABYMOY_ORDER_STORE: optional("file | blobs | auto (default: Netlify Blobs on Netlify, .data/*.json locally)."),
  URL: optional("Set by Netlify."),
});
