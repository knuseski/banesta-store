import { useState, useEffect } from 'react';
import type { Product } from '../types/Product';
import { products as initialProducts } from '../data/products';

const STORAGE_KEY = 'banesta_products';

export function useProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Load products with simulated delay for loading state
  useEffect(() => {
    const loadProducts = () => {
      setLoading(true);

      // Simulate loading delay
      setTimeout(() => {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          try {
            setProducts(JSON.parse(stored));
          } catch (error) {
            console.error('Failed to parse stored products:', error);
            setProducts(initialProducts);
          }
        } else {
          setProducts(initialProducts);
        }
        setLoading(false);
      }, 800); // 800ms loading delay
    };

    loadProducts();
  }, []);

  // Save to localStorage whenever products change
  useEffect(() => {
    if (!loading && products.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
    }
  }, [products, loading]);

  const addProduct = (product: Omit<Product, 'id'>) => {
    const newProduct: Product = {
      ...product,
      id: Math.max(0, ...products.map(p => p.id)) + 1,
    };
    setProducts([...products, newProduct]);
    return newProduct;
  };

  const updateProduct = (id: number, updates: Partial<Product>) => {
    setProducts(products.map(p =>
      p.id === id ? { ...p, ...updates } : p
    ));
  };

  const deleteProduct = (id: number) => {
    setProducts(products.filter(p => p.id !== id));
  };

  const resetProducts = () => {
    setProducts(initialProducts);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initialProducts));
  };

  return {
    products,
    loading,
    addProduct,
    updateProduct,
    deleteProduct,
    resetProducts,
  };
}
