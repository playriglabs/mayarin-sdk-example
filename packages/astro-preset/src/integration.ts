import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";

/** Routes every commerce app shares; entrypoints live in ./routes. */
const ROUTES: [pattern: string, file: string][] = [
  ["/api/checkout", "api/checkout.ts"],
  ["/api/orders/[id]", "api/order.ts"],
  ["/api/pay/[id]", "api/pay.ts"],
  ["/api/webhooks/mayarin", "api/webhook.ts"],
  ["/api/mock-pay/[id]", "api/mock-pay.ts"],
  ["/order/[id]", "order.astro"],
  ["/pay/[id]", "pay.astro"],
  ["/mock-pay/[id]", "mock-pay.astro"],
  ["/cek-transaksi", "track.astro"],
];

/**
 * Inject the checkout, payment, order and webhook routes. The app provides two files:
 *  - `src/commerce.ts` exporting `kit` (from `createCommerceKit`)
 *  - `src/layouts/Layout.astro` taking a `title` prop
 */
export const commerceRoutes = (): AstroIntegration => ({
  name: "@repo/commerce-routes",
  hooks: {
    "astro:config:setup": ({ config, injectRoute, updateConfig }) => {
      const root = fileURLToPath(config.root);
      updateConfig({
        vite: {
          resolve: {
            alias: {
              "@commerce/kit": join(root, "src/commerce.ts"),
              "@commerce/Layout.astro": join(root, "src/layouts/Layout.astro"),
            },
          },
        },
      });
      for (const [pattern, file] of ROUTES)
        injectRoute({ pattern, entrypoint: new URL(`./routes/${file}`, import.meta.url), prerender: false });
    },
  },
});
