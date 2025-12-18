import {createContext, useContext, useState, useEffect, type ReactNode} from 'react';
import type { CartItem, Order, CustomerInfo, ShippingInfo } from '../types/Cart';

const CART_STORAGE_KEY = 'banesta_cart';
const ORDERS_STORAGE_KEY = 'banesta_orders';

interface CartContextType {
  cart: CartItem[];
  orders: Order[];
  addToCart: (productId: number, quantity?: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
  getCartItemsCount: () => number;
  createOrder: (customerInfo: CustomerInfo, shippingInfo: ShippingInfo, total: number) => Order;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>(() => {
    const stored = localStorage.getItem(CART_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    const stored = localStorage.getItem(ORDERS_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  });

  // Save cart to localStorage
  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  // Save orders to localStorage
  useEffect(() => {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  }, [orders]);

  const addToCart = (productId: number, quantity: number = 1) => {
    setCart(currentCart => {
      const existingItem = currentCart.find(item => item.productId === productId);
      if (existingItem) {
        return currentCart.map(item =>
          item.productId === productId
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...currentCart, { productId, quantity }];
    });
  };

  const updateQuantity = (productId: number, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart(currentCart =>
      currentCart.map(item =>
        item.productId === productId ? { ...item, quantity } : item
      )
    );
  };

  const removeFromCart = (productId: number) => {
    setCart(currentCart => currentCart.filter(item => item.productId !== productId));
  };

  const clearCart = () => {
    setCart([]);
  };

  const getCartItemsCount = () => {
    return cart.reduce((total, item) => total + item.quantity, 0);
  };

  const createOrder = (
    customerInfo: CustomerInfo,
    shippingInfo: ShippingInfo,
    total: number
  ): Order => {
    const orderNumber = `BNS${Date.now().toString().slice(-8)}`;
    const newOrder: Order = {
      id: Date.now(),
      orderNumber,
      date: new Date().toISOString(),
      items: [...cart],
      customerInfo,
      shippingInfo,
      total,
      status: 'completed',
    };

    setOrders(currentOrders => [newOrder, ...currentOrders]);
    clearCart();
    return newOrder;
  };

  const value = {
    cart,
    orders,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    getCartItemsCount,
    createOrder,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCartContext() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCartContext must be used within a CartProvider');
  }
  return context;
}
