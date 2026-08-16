export default function StockTag({ stockQuantity }: { stockQuantity: number | null }) {
  if (stockQuantity === null) return null;

  if (stockQuantity <= 0) {
    return (
      <span className="inline-block rounded-full bg-red-500/10 text-red-600 dark:text-red-400 text-xs px-2 py-0.5">
        Out of stock
      </span>
    );
  }

  return (
    <span className="inline-block rounded-full bg-black/5 dark:bg-white/10 text-black/60 dark:text-white/60 text-xs px-2 py-0.5">
      {stockQuantity} in stock
    </span>
  );
}
