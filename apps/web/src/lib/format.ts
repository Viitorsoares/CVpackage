const monthFormatter = new Intl.DateTimeFormat("pt-BR", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatMonth(value: string) {
  return monthFormatter.format(new Date(`${value}-01T00:00:00.000Z`));
}

export function formatPeriod(start: string, end: string | null) {
  return `${formatMonth(start)} – ${end ? formatMonth(end) : "atual"}`;
}

export const workModeLabels = {
  REMOTE: "Remoto",
  HYBRID: "Híbrido",
  ONSITE: "Presencial",
} as const;

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "long" }).format(new Date(value));
}
