import netlify from "@astrojs/netlify";
import node from "@astrojs/node";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import type { AstroUserConfig } from "astro";
import { envField } from "astro/config";
import { commerceRoutes } from "./integration";

export { commerceRoutes };

export type DeployTarget = "node" | "netlify";

/**
 * Where the build runs: Netlify sets `NETLIFY=true` in its build image, so the same
 * app builds a Netlify Function there and a standalone Node server everywhere else.
 * Force one with `DEPLOY_TARGET=netlify|node`.
 */
export const deployTarget = (): DeployTarget =>
  process.env.DEPLOY_TARGET === "netlify" || (process.env.DEPLOY_TARGET !== "node" && process.env.NETLIFY === "true")
    ? "netlify"
    : "node";

const secret = (optional = true) => envField.string({ context: "server", access: "secret", optional });

/**
 * Environment of one app, every name prefixed with the app's id (`GAMING_MAYARIN_SECRET_KEY`...),
 * read through `astro:env/server`. Each app keeps its own `.env`.
 */
export const commerceEnvSchema = (prefix: string) => ({
  [`${prefix}_MAYARIN_SECRET_KEY`]: secret(),
  [`${prefix}_MAYARIN_API_URL`]: envField.string({ context: "server", access: "secret", default: "https://api.mayarin.xyz" }),
  [`${prefix}_MAYARIN_WEBHOOK_SECRET`]: secret(),
  [`${prefix}_MAYARIN_MERCHANT_ID`]: secret(),
  [`${prefix}_MAYARIN_MERCHANT_NAME`]: secret(),
  [`${prefix}_MAYARIN_MERCHANT_CITY`]: envField.string({ context: "server", access: "secret", default: "Jakarta" }),
  [`${prefix}_MAYARIN_MERCHANT_COUNTRY`]: envField.string({ context: "server", access: "secret", default: "ID" }),
  /** Public origin for absolute image URLs. On Netlify, falls back to the `URL` it provides. */
  [`${prefix}_SITE_URL`]: secret(),
  /** file | blobs | auto (default: Blobs on Netlify, JSON file elsewhere). */
  [`${prefix}_ORDER_STORE`]: envField.enum({ context: "server", access: "secret", values: ["file", "blobs", "auto"], default: "auto" }),
  /** Set by Netlify at runtime. */
  URL: secret(),
});

/** Astro config shared by every app in apps/*: SSR, React islands, Tailwind v4, typed env, shared checkout routes. */
export function defineCommerceApp(opts: { port: number; envPrefix: string; config?: AstroUserConfig }): AstroUserConfig {
  const target = deployTarget();
  return {
    output: "server",
    adapter: target === "netlify" ? netlify() : node({ mode: "standalone" }),
    integrations: [react(), commerceRoutes()],
    server: { port: opts.port },
    env: { schema: commerceEnvSchema(opts.envPrefix), validateSecrets: false },
    vite: {
      plugins: [tailwindcss()],
      // Let Vite transform these in dev SSR instead of handing them to Node: workspace packages
      // ship TypeScript source, and ts-belt 3 ships ESM with directory imports Node refuses.
      ssr: { noExternal: [/^@repo\//, "@mobily/ts-belt"] },
    },
    ...opts.config,
  };
}
