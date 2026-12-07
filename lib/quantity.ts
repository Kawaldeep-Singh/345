export function parseQuantity(value: string | string[] | undefined): number {
  if (typeof value !== "string" || !/^[1-3]$/.test(value)) return 1;
  return Number(value);
}
