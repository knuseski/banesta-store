export type Category = {
  id: number;
  name: string;
  erpName: string;
  sortOrder: number;
  productCount: number;
  inStockCount: number;
};

export type Brand = {
  id: number;
  name: string;
  productCount: number;
  inStockCount: number;
};

export type Product = {
  id: number;
  name: string;
  categoryId: number | null;
  categoryName: string | null;
  brandId: number | null;
  brandName: string | null;
  price: number;
  priceExclVat: number;
  vatRate: number;
  unit: string | null;
  inStock: boolean;
  stockQty: number;
  catalogNumber: string | null;
  countryOfOrigin: string | null;
  slug: string | null;
  shortDescription: string | null;
  description: string | null;
  featured: boolean;
  primaryImage: string | null;
};

export type ProductFilters = {
  search?: string;
  categoryId?: number;
  brandId?: number;
  inStockOnly?: boolean;
  page?: number;
  pageSize?: number;
};

export type Paged<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
};

export type RequestItemInput = {
  productId: number;
  quantity: number;
};

export type RequestInput = {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  note?: string;
  items: RequestItemInput[];
  /** The account the request belongs to. Set by the route from the session, never by the browser. */
  userId?: number | null;
};

export type CreatedRequest = {
  id: number;
  reference: string;
  total: number;
};
