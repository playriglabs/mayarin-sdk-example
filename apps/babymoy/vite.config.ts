import netlify from "@sveltejs/adapter-netlify";
import node from "@sveltejs/adapter-node";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

/**
 * Netlify sets NETLIFY=true in its build image: build Netlify Functions there,
 * a standalone Node server everywhere else. Force one with DEPLOY_TARGET=netlify|node.
 */
const target =
  process.env.DEPLOY_TARGET === "netlify" || (process.env.DEPLOY_TARGET !== "node" && process.env.NETLIFY === "true")
    ? "netlify"
    : "node";

export default defineConfig({
  plugins: [tailwindcss(), sveltekit({ adapter: target === "netlify" ? netlify() : node() })],
  // `@/x` is `src/x`, as in apps/gaming (paths in tsconfig.json mirror this for the type checker).
  resolve: { alias: [{ find: /^@\//, replacement: fileURLToPath(new URL("./src/", import.meta.url)) }] },
  server: { port: 4322 },
  preview: { port: 4322 },
  // Workspace packages ship TypeScript source, and ts-belt 3 ships ESM with directory imports: let Vite bundle them.
  ssr: { noExternal: [/^@repo\//, "@mobily/ts-belt"] },
});
