import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { listings } from "@/lib/db/schema";
import { CATEGORIES, categoryLabel, type CategorySlug } from "@/lib/categories";
import { formatPrice } from "@/lib/currency";
import StockTag from "@/components/stock-tag";

export default async function Home({ searchParams }: PageProps<"/">) {
  const { category: categoryParam } = await searchParams;
  const category =
    typeof categoryParam === "string" &&
    CATEGORIES.some((c) => c.slug === categoryParam)
      ? (categoryParam as CategorySlug)
      : null;

  const db = getDb();
  const allListings = await db.query.listings.findMany({
    where: category
      ? and(eq(listings.active, true), eq(listings.category, category))
      : eq(listings.active, true),
    orderBy: desc(listings.createdAt),
    limit: 48,
  });

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-semibold mb-6">Browse</h1>

      <div className="flex gap-1 overflow-x-auto border-b border-black/10 dark:border-white/10 mb-6">
        <Link
          href="/"
          className={`shrink-0 whitespace-nowrap px-4 py-2 text-sm rounded-t-lg border border-b-0 -mb-px ${
            !category
              ? "border-black/10 dark:border-white/10 bg-background font-medium"
              : "border-transparent text-black/50 dark:text-white/50 hover:text-foreground"
          }`}
        >
          All
        </Link>
        {CATEGORIES.map((c) => (
          <Link
            key={c.slug}
            href={`/?category=${c.slug}`}
            className={`shrink-0 whitespace-nowrap px-4 py-2 text-sm rounded-t-lg border border-b-0 -mb-px ${
              category === c.slug
                ? "border-black/10 dark:border-white/10 bg-background font-medium"
                : "border-transparent text-black/50 dark:text-white/50 hover:text-foreground"
            }`}
          >
            {c.label}
          </Link>
        ))}
      </div>

      {allListings.length === 0 ? (
        <p className="text-sm text-black/60 dark:text-white/60">
          {category
            ? `Nothing posted in ${categoryLabel(category)} yet.`
            : "Nothing posted yet. Sign up and become a seller to be the first."}
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {allListings.map((listing) => (
            <Link
              key={listing.id}
              href={`/listings/${listing.id}`}
              className="rounded-lg border border-black/10 dark:border-white/10 overflow-hidden hover:border-black/30 dark:hover:border-white/30"
            >
              <div className="aspect-square bg-black/5 dark:bg-white/5 flex items-center justify-center">
                {listing.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={listing.imageUrl}
                    alt={listing.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs text-black/40 dark:text-white/40">
                    No photo
                  </span>
                )}
              </div>
              <div className="p-3">
                <div className="text-xs uppercase tracking-wide text-black/50 dark:text-white/50">
                  {categoryLabel(listing.category)}
                </div>
                <div className="font-medium truncate">{listing.title}</div>
                <div className="text-sm">{formatPrice(listing.priceCents)}</div>
                {listing.type === "item" && (
                  <div className="mt-1">
                    <StockTag stockQuantity={listing.stockQuantity} />
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
