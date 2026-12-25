// Formatted by hand rather than through Intl so a server render and a client render always produce
// the same string. Intl output can differ between the Node build and the browser, and in React that
// surfaces as a hydration mismatch rather than as a wrong number.
export function formatDen(value: number): string {
  const [whole, fraction] = Math.abs(value).toFixed(2).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${value < 0 ? '-' : ''}${grouped},${fraction}`;
}

export function formatQty(value: number, unit: string | null): string {
  const rounded = Number.isInteger(value) ? String(value) : value.toFixed(2).replace('.', ',');
  return unit ? `${rounded} ${unit}` : rounded;
}

// The five request states, in the words the shop uses. A third page is about to need them, so they
// live here rather than being copied again.
export const STATUS_LABELS: Record<string, string> = {
  new: 'Ново',
  confirmed: 'Потврдено',
  ready: 'Подготвено',
  collected: 'Преземено',
  cancelled: 'Откажано'
};

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}
