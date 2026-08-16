export const CATEGORIES = [
  { slug: "services", label: "Services" },
  { slug: "general_goods", label: "General Goods" },
  { slug: "hair_cosmetics", label: "Hair & Cosmetics" },
  { slug: "apparel", label: "Apparel" },
  { slug: "home_decor", label: "Home & Decor" },
  { slug: "health_wellness", label: "Health & Wellness" },
] as const;

export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug) as [
  (typeof CATEGORIES)[number]["slug"],
  ...(typeof CATEGORIES)[number]["slug"][],
];

export type CategorySlug = (typeof CATEGORIES)[number]["slug"];

export function categoryLabel(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug)?.label ?? slug;
}
