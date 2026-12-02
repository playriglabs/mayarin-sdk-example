import { defineConfig } from "astro/config";
import { defineCommerceApp } from "@repo/astro-preset";

export default defineConfig(defineCommerceApp({ port: 4321, envPrefix: "GAMING" }));
