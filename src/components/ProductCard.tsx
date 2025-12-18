import { Card } from 'primereact/card';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import type {Product} from "../types/Product.ts";

interface ProductCardProps {
  product: Product;
  onViewDetails: (product: Product) => void;
}

export function ProductCard({ product, onViewDetails }: ProductCardProps) {
  const header = (
    <img
      alt={product.name}
      src={product.image}
      className="w-full h-64 object-cover"
    />
  );

  const footer = (
    <div className="flex justify-between items-center">
      <span className="text-2xl font-bold text-primary-700">
        {product.price.toLocaleString('mk-MK')} ден
      </span>
      <Button
        label="Детали"
        icon="pi pi-eye"
        onClick={() => onViewDetails(product)}
      />
    </div>
  );

  return (
    <Card
      title={product.name}
      subTitle={`${product.brand} - ${product.category}`}
      header={header}
      footer={footer}
      className="product-card h-full shadow-md hover:shadow-xl hover:scale-105 cursor-pointer"
    >
      <div className="space-y-2">
        <p className="text-gray-600 line-clamp-3">{product.description}</p>
        <div className="flex gap-2">
          {product.inStock ? (
            <Tag severity="success" value="Достапно" icon="pi pi-check" />
          ) : (
            <Tag severity="danger" value="Нема на залиха" icon="pi pi-times" />
          )}
        </div>
      </div>
    </Card>
  );
}
