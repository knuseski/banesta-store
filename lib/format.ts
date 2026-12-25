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
  awaiting_stock: 'Се очекува',
  awaiting_customer: 'Потребна потврда',
  confirmed: 'Потврдено',
  ready: 'Подготвено',
  collected: 'Преземено',
  cancelled: 'Откажано'
};

// What the customer is told, which is not always what the shop calls it: on their own page the
// status has to say what to do, not describe a fact.
export const CUSTOMER_STATUS_LABELS: Record<string, string> = {
  ...STATUS_LABELS,
  new: 'Во обработка',
  awaiting_stock: 'Ја чекаме стоката',
  awaiting_customer: 'Потребна е ваша потврда',
  ready: 'Подготвено за преземање'
};

export function customerStatusLabel(status: string): string {
  return CUSTOMER_STATUS_LABELS[status] ?? status;
}

// The colour a status pill carries. Amber is the one that needs someone to act.
export const STATUS_TONE: Record<string, string> = {
  new: 'bg-gray-100 text-gray-700',
  awaiting_stock: 'bg-blue-100 text-blue-800',
  awaiting_customer: 'bg-amber-100 text-amber-900',
  confirmed: 'bg-green-100 text-green-800',
  ready: 'bg-green-100 text-green-800',
  collected: 'bg-gray-100 text-gray-600',
  cancelled: 'bg-red-100 text-red-800'
};

export function statusTone(status: string): string {
  return STATUS_TONE[status] ?? 'bg-gray-100 text-gray-700';
}

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}
