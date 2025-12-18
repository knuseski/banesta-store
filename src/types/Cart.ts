export type CartItem = {
  productId: number;
  quantity: number;
};

export type CustomerInfo = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
};

export type ShippingInfo = {
  address: string;
  city: string;
  postalCode: string;
  country: string;
  notes?: string;
};

export type PaymentInfo = {
  cardNumber: string;
  cardHolder: string;
  expiryDate: string;
  cvv: string;
};

export type Order = {
  id: number;
  orderNumber: string;
  date: string;
  items: CartItem[];
  customerInfo: CustomerInfo;
  shippingInfo: ShippingInfo;
  total: number;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
};
