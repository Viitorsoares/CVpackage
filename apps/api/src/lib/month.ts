/** Date (dia 1, UTC) -> "AAAA-MM". Nulo permanece nulo. */
export function toMonth(date: Date): string;
export function toMonth(date: Date | null): string | null;
export function toMonth(date: Date | null) {
  return date ? date.toISOString().slice(0, 7) : null;
}
