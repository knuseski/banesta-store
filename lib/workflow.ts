// The request lifecycle: which status may follow which, and what a review of the lines means for
// the request as a whole. The rules live here as plain functions over plain data so they can be
// tested without a database, and so there is exactly one place that decides what is legal.

export const STATUSES = [
  'new',
  'awaiting_stock',
  'awaiting_customer',
  'confirmed',
  'ready',
  'collected',
  'cancelled'
] as const;

export type RequestStatus = (typeof STATUSES)[number];

export const FINAL_STATUSES: RequestStatus[] = ['collected', 'cancelled'];

// Who is expected to act next. The admin's queue is read by this: anything the shop owes an answer
// on is 'shop', anything sitting with the buyer is 'customer'.
export const WAITING_ON: Record<RequestStatus, 'shop' | 'customer' | 'nobody'> = {
  new: 'shop',
  awaiting_stock: 'shop',
  awaiting_customer: 'customer',
  confirmed: 'shop',
  ready: 'customer',
  collected: 'nobody',
  cancelled: 'nobody'
};

// Every legal move, and whose move it is. A customer may only ever answer an offer the shop made;
// everything else is the shop's. Cancelling is deliberately wide on the shop's side and narrow on
// the customer's: the shop can stop at any point before the goods are handed over, the customer
// only while they are the one being asked.
const TRANSITIONS: Record<
  RequestStatus,
  Partial<Record<RequestStatus, Array<'shop' | 'customer'>>>
> = {
  new: {
    confirmed: ['shop'],
    awaiting_customer: ['shop'],
    awaiting_stock: ['shop'],
    cancelled: ['shop', 'customer']
  },
  awaiting_stock: {
    confirmed: ['shop'],
    awaiting_customer: ['shop'],
    cancelled: ['shop', 'customer']
  },
  awaiting_customer: {
    confirmed: ['customer'],
    awaiting_stock: ['shop'],
    cancelled: ['shop', 'customer']
  },
  // Stock can disappear between agreeing and picking. Re-opening the offer is kinder than
  // cancelling a live order over one missing item.
  confirmed: {
    ready: ['shop'],
    awaiting_customer: ['shop'],
    awaiting_stock: ['shop'],
    cancelled: ['shop']
  },
  ready: {
    collected: ['shop'],
    awaiting_customer: ['shop'],
    cancelled: ['shop']
  },
  collected: {},
  cancelled: {}
};

export function canTransition(
  from: RequestStatus,
  to: RequestStatus,
  actor: 'shop' | 'customer'
): boolean {
  return TRANSITIONS[from]?.[to]?.includes(actor) ?? false;
}

export function allowedTransitions(
  from: RequestStatus,
  actor: 'shop' | 'customer'
): RequestStatus[] {
  return STATUSES.filter((to) => canTransition(from, to, actor));
}

export type ReviewedLine = {
  quantity: number;
  confirmedQuantity: number | null;
  unitPrice: number;
};

export function isReviewed(line: ReviewedLine): boolean {
  return line.confirmedQuantity !== null;
}

export function isChanged(line: ReviewedLine): boolean {
  return line.confirmedQuantity !== null && line.confirmedQuantity !== line.quantity;
}

// What the shop will actually hand over, priced at the rates frozen when the request was filed. A
// sync may have moved the catalogue since; what the customer was quoted is what they pay.
export function agreedTotal(lines: ReviewedLine[]): number {
  const total = lines.reduce(
    (sum, line) => sum + (line.confirmedQuantity ?? line.quantity) * line.unitPrice,
    0
  );
  return Math.round(total * 100) / 100;
}

/**
 * Where a review leaves the request.
 *
 * Untouched lines count as accepted in full, so confirming a request the admin never edited does
 * what they expect. If the shop cut anything the customer has to agree to the smaller order; if
 * nothing survived at all there is no order left to agree to, and the request is simply refused.
 */
export function statusAfterReview(lines: ReviewedLine[]): RequestStatus {
  if (lines.length === 0) return 'cancelled';
  const supplied = lines.map((line) => line.confirmedQuantity ?? line.quantity);
  if (supplied.every((q) => q === 0)) return 'cancelled';
  return lines.some(isChanged) ? 'awaiting_customer' : 'confirmed';
}
