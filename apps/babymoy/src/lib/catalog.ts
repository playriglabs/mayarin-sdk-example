/**
 * BABYMOY catalog. Products live in src/data/catalog.json, the merchant's own data
 * (like apps/gaming/src/data/games.json); this file only reads it. Shared by server
 * (pricing, validation) and browser (cart display). Prices on the server are the only
 * ones that count.
 */
import data from "@/data/catalog.json";
import { A, O, pipe } from "@repo/core/fp";

export type Category = "rompers" | "bodysuits" | "dresses" | "outerwear" | "sets" | "tops" | "gifts";
export type SizeChart = "baby" | "kids";

export interface Store {
  slug: string;
  name: string;
  tagline: string;
  area: string;
  cover: string;
}

export interface Size {
  label: string;
  fit: string;
  inStock: boolean;
}

export interface Product {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  details: string[];
  store: string;
  category: Category;
  /** SGD. */
  price: number;
  images: string[];
  /** Public image URL for the hosted checkout (Mayarin cannot load localhost paths). Falls back to images[0] on a public origin. */
  checkoutImage?: string;
  chart: SizeChart;
  sizes: Size[];
}

export const CURRENCY = "SGD" as const;
/** Each store ships separately: flat delivery per store in the order. */
export const DELIVERY_PER_STORE = 4.5;
export const MAX_QTY = 10;

export const CATEGORY_LABEL: Record<Category, string> = {
  rompers: "Rompers",
  bodysuits: "Bodysuits",
  dresses: "Dresses",
  outerwear: "Outerwear",
  sets: "Sets",
  tops: "Tops",
  gifts: "Gifts & bundles",
};

export interface SizeGuide {
  columns: string[];
  rows: { label: string; values: string[] }[];
  notes: string[];
}

export const SIZE_GUIDES: Record<SizeChart, SizeGuide> = {
  baby: {
    columns: ["0–3M", "3–6M", "6–12M", "12–18M"],
    rows: [
      { label: "Baby height", values: ["56–62", "62–68", "68–80", "80–86"] },
      { label: "Chest, laid flat", values: ["21", "22", "23.5", "24.5"] },
      { label: "Body length", values: ["34", "37", "41", "44"] },
      { label: "Sleeve length", values: ["18", "20", "23", "26"] },
    ],
    notes: [
      "Centimetres, measured on the garment laid flat. Allow up to 1 cm either way.",
      "Between sizes, size up: babies grow faster than you think.",
    ],
  },
  kids: {
    columns: ["2Y", "3–4Y", "5–6Y", "7–8Y"],
    rows: [
      { label: "Child height", values: ["86–92", "98–110", "110–122", "122–134"] },
      { label: "Chest, laid flat", values: ["26.5", "28", "30", "32"] },
      { label: "Back length", values: ["36", "40", "44", "48"] },
      { label: "Sleeve length", values: ["29", "33", "37", "41"] },
    ],
    notes: [
      "Centimetres, measured on the garment laid flat. Allow up to 1 cm either way.",
      "Between sizes, size up for room to grow.",
    ],
  },
};

const STORES = data.stores as Store[];
const PRODUCTS = data.products as Product[];

export const getStores = () => STORES;
export const getStore = (slug: string): O.Option<Store> => pipe(STORES, A.find((s) => s.slug === slug));
export const getProducts = () => PRODUCTS;
export const getProduct = (slug: string): O.Option<Product> => pipe(PRODUCTS, A.find((p) => p.slug === slug));
export const productsOf = (store: string) => PRODUCTS.filter((p) => p.store === store);
export const categories = (): Category[] => [...new Set(PRODUCTS.map((p) => p.category))];

export const inStockLabels = (p: Product) =>
  pipe(p.sizes, A.filter((s) => s.inStock), A.map((s) => s.label), A.join(", "));

/** Line SKU of a product in one size. */
export const skuOf = (slug: string, size: string) => `${slug}:${size}`;
