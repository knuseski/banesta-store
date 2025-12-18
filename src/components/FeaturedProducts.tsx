import { ProductCard } from './ProductCard';
import type { Product } from '../types/Product';

interface FeaturedProductsProps {
  products: Product[];
  onViewDetails: (product: Product) => void;
  title: string;
  icon?: string;
}

export function FeaturedProducts({
  products,
  onViewDetails,
  title,
  icon = 'pi-star'
}: FeaturedProductsProps) {
  return (
    <div className="mb-8">
      <div className="flex items-center gap-3 mb-6">
        <i className={`pi ${icon} text-3xl text-primary-700`}></i>
        <h2 className="text-3xl font-bold text-gray-800">{title}</h2>
      </div>
      <div className="products-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onViewDetails={onViewDetails}
          />
        ))}
      </div>
    </div>
  );
}
