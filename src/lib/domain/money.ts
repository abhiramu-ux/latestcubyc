/** Indian digit grouping: 12,00,000 */
export function groupIndian(n: number): string {
  const neg = n < 0;
  const s = String(Math.round(Math.abs(n)));
  if (s.length <= 3) return (neg ? "-" : "") + s;
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return (neg ? "-" : "") + rest + "," + last3;
}

export function formatINR(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "–";
  return "₹" + groupIndian(n);
}

export function formatLakh(n: number): string {
  if (Math.abs(n) >= 10000000) return (n / 10000000).toFixed(2) + " Cr";
  return (n / 100000).toFixed(1) + " L";
}
