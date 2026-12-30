// The shape the templates need, kept apart from lib/requests.ts so that rendering a message pulls
// in no database client: the templates are pure, and their tests should not need Postgres.
export type NotifiableRequest = {
  id: number;
  reference: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  note: string | null;
  total: number;
  createdAt: string;
  items: { productName: string; unit: string | null; unitPrice: number; quantity: number }[];
};
