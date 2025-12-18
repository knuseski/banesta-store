export type Product = {
  id: number;
  name: string;
  category: string;
  brand: string;
  price: number;
  description: string;
  image: string;
  specifications: {
    [key: string]: string;
  };
  inStock: boolean;
};
