import * as env from "$app/env/private";
import { createOrderStore } from "@repo/core/store";
import { createCommerceKit, mayarinEnvFrom, storeKindFrom } from "@repo/mayarin";
import { CURRENCY } from "@/lib/catalog";
import { buildDraft } from "@/lib/server/draft";

const PREFIX = "BABYMOY";

const raw = { ...env, BABYMOY_MAYARIN_MERCHANT_CITY: env.BABYMOY_MAYARIN_MERCHANT_CITY ?? "Singapore", BABYMOY_MAYARIN_MERCHANT_COUNTRY: env.BABYMOY_MAYARIN_MERCHANT_COUNTRY ?? "SG" };

export const kit = createCommerceKit({
  env: mayarinEnvFrom(raw, PREFIX, { merchantId: "babymoy", merchantName: "BABYMOY", devUrl: "http://localhost:4322" }),
  store: createOrderStore({ name: "babymoy", kind: storeKindFrom(env, PREFIX) }),
  orderPrefix: "BM",
  currency: CURRENCY,
  locale: "en",
  buildDraft,
});
