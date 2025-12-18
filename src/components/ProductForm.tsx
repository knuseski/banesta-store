import { useState, useEffect } from 'react';
import { Dialog } from 'primereact/dialog';
import { InputText } from 'primereact/inputtext';
import { InputNumber } from 'primereact/inputnumber';
import { InputTextarea } from 'primereact/inputtextarea';
import { Button } from 'primereact/button';
import { Checkbox } from 'primereact/checkbox';
import type { Product } from '../types/Product';

interface ProductFormProps {
  visible: boolean;
  product: Product | null;
  onHide: () => void;
  onSave: (product: Omit<Product, 'id'> | Product) => void;
}

export function ProductForm({ visible, product, onHide, onSave }: ProductFormProps) {
  const [formData, setFormData] = useState<Omit<Product, 'id'>>({
    name: '',
    category: '',
    brand: '',
    price: 0,
    description: '',
    image: '',
    specifications: {},
    inStock: true,
  });

  const [specKey, setSpecKey] = useState('');
  const [specValue, setSpecValue] = useState('');

  useEffect(() => {
    if (product) {
      setFormData(product);
    } else {
      setFormData({
        name: '',
        category: '',
        brand: '',
        price: 0,
        description: '',
        image: '',
        specifications: {},
        inStock: true,
      });
    }
  }, [product, visible]);

  const handleSubmit = () => {
    if (product) {
      onSave({ ...formData, id: product.id });
    } else {
      onSave(formData);
    }
    onHide();
  };

  const addSpecification = () => {
    if (specKey && specValue) {
      setFormData({
        ...formData,
        specifications: {
          ...formData.specifications,
          [specKey]: specValue,
        },
      });
      setSpecKey('');
      setSpecValue('');
    }
  };

  const removeSpecification = (key: string) => {
    const { [key]: _, ...rest } = formData.specifications;
    setFormData({ ...formData, specifications: rest });
  };

  return (
    <Dialog
      header={product ? 'Измени производ' : 'Додади производ'}
      visible={visible}
      style={{ width: '50vw' }}
      breakpoints={{ '960px': '75vw', '641px': '95vw' }}
      onHide={onHide}
      footer={
        <div className="flex justify-end gap-2">
          <Button label="Откажи" icon="pi pi-times" onClick={onHide} severity="secondary" />
          <Button label="Зачувај" icon="pi pi-check" onClick={handleSubmit} />
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="block mb-2 font-medium">Име на производ</label>
          <InputText
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block mb-2 font-medium">Категорија</label>
            <InputText
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full"
            />
          </div>
          <div>
            <label className="block mb-2 font-medium">Бренд</label>
            <InputText
              value={formData.brand}
              onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
              className="w-full"
            />
          </div>
        </div>

        <div>
          <label className="block mb-2 font-medium">Цена (ден)</label>
          <InputNumber
            value={formData.price}
            onValueChange={(e) => setFormData({ ...formData, price: e.value || 0 })}
            className="w-full"
            mode="decimal"
            minFractionDigits={0}
            maxFractionDigits={2}
          />
        </div>

        <div>
          <label className="block mb-2 font-medium">Опис</label>
          <InputTextarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="w-full"
            rows={3}
          />
        </div>

        <div>
          <label className="block mb-2 font-medium">URL на слика</label>
          <InputText
            value={formData.image}
            onChange={(e) => setFormData({ ...formData, image: e.target.value })}
            className="w-full"
            placeholder="https://example.com/image.jpg"
          />
        </div>

        <div className="flex items-center gap-2">
          <Checkbox
            inputId="inStock"
            checked={formData.inStock}
            onChange={(e) => setFormData({ ...formData, inStock: e.checked || false })}
          />
          <label htmlFor="inStock" className="font-medium">Достапно на залиха</label>
        </div>

        <div>
          <label className="block mb-2 font-medium">Спецификации</label>
          <div className="space-y-2">
            {Object.entries(formData.specifications).map(([key, value]) => (
              <div key={key} className="flex items-center gap-2 bg-gray-50 p-2 rounded">
                <span className="flex-1">
                  <strong>{key}:</strong> {value}
                </span>
                <Button
                  icon="pi pi-times"
                  rounded
                  text
                  severity="danger"
                  onClick={() => removeSpecification(key)}
                />
              </div>
            ))}
            <div className="flex gap-2">
              <InputText
                value={specKey}
                onChange={(e) => setSpecKey(e.target.value)}
                placeholder="Клуч"
                className="flex-1"
              />
              <InputText
                value={specValue}
                onChange={(e) => setSpecValue(e.target.value)}
                placeholder="Вредност"
                className="flex-1"
              />
              <Button
                icon="pi pi-plus"
                onClick={addSpecification}
                disabled={!specKey || !specValue}
              />
            </div>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
