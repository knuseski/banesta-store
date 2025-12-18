import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import { Divider } from 'primereact/divider';
import { useCartContext } from '../context/CartContext';
import { useRef } from 'react';
import { Toast } from 'primereact/toast';
import type {Product} from "../types/Product.ts";

interface ProductDetailsProps {
  product: Product | null;
  visible: boolean;
  onHide: () => void;
}

export function ProductDetails({ product, visible, onHide }: ProductDetailsProps) {
  const { addToCart } = useCartContext();
  const toast = useRef<Toast>(null);

  if (!product) return null;

  const handleAddToCart = () => {
    addToCart(product.id, 1);
    toast.current?.show({
      severity: 'success',
      summary: 'Додадено',
      detail: `${product.name} е додаден во кошничка`,
      life: 3000
    });
  };

  return (
    <>
      <Toast ref={toast} />
      <Dialog
        header={product.name}
        visible={visible}
        style={{ width: '50vw' }}
        breakpoints={{ '960px': '75vw', '641px': '95vw' }}
        onHide={onHide}
        footer={
          <div className="flex justify-between items-center">
            <span className="text-3xl font-bold text-primary-700">
              {product.price.toLocaleString('mk-MK')} ден
            </span>
            <div className="flex gap-2">
              <Button
                label="Затвори"
                icon="pi pi-times"
                onClick={onHide}
                severity="secondary"
              />
              <Button
                label="Додади во кошничка"
                icon="pi pi-shopping-cart"
                disabled={!product.inStock}
                onClick={handleAddToCart}
              />
            </div>
          </div>
        }
      >
      <div className="space-y-4">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-96 object-cover rounded-lg"
        />

        <div className="flex gap-2 items-center">
          <Tag value={product.brand} severity="info" />
          <Tag value={product.category} />
          {product.inStock ? (
            <Tag severity="success" value="Достапно" icon="pi pi-check" />
          ) : (
            <Tag severity="danger" value="Нема на залиха" icon="pi pi-times" />
          )}
        </div>

        <Divider />

        <div>
          <h3 className="text-xl font-semibold mb-2">Опис</h3>
          <p className="text-gray-700">{product.description}</p>
        </div>

        <Divider />

        <div>
          <h3 className="text-xl font-semibold mb-3">Спецификации</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Object.entries(product.specifications).map(([key, value]) => (
              <div key={key} className="bg-gray-50 p-3 rounded">
                <div className="text-sm text-gray-500">{key}</div>
                <div className="font-medium">{value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      </Dialog>
    </>
  );
}
