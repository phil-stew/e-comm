const formatter = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
});

export function formatPrice(cents: number) {
  return formatter.format(cents / 100);
}
