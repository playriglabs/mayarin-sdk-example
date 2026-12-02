import * as env from "astro:env/server";
import { createOrderStore } from "@repo/core/store";
import { createCommerceKit, mayarinEnvFrom, storeKindFrom } from "@repo/mayarin";
import { buildDraft } from "@/lib/draft";

const PREFIX = "GAMING";

export const kit = createCommerceKit({
  env: mayarinEnvFrom(env, PREFIX, { merchantId: "gamingfun", merchantName: "GamingFun", devUrl: "http://localhost:4321" }),
  store: createOrderStore({ name: "gaming", kind: storeKindFrom(env, PREFIX) }),
  orderPrefix: "GF",
  buildDraft,
});
