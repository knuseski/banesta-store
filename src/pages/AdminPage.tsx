import { useState } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import { Skeleton } from 'primereact/skeleton';
import { confirmDialog, ConfirmDialog } from 'primereact/confirmdialog';
import { Toast } from 'primereact/toast';
import { useRef } from 'react';
import { ProductForm } from '../components/ProductForm';
import { BreadcrumbNav } from '../components/BreadcrumbNav';
import { useProducts } from '../hooks/useProducts';
import type { Product } from '../types/Product';
import {Link} from "react-router-dom";

export function AdminPage() {
  const { products, loading, addProduct, updateProduct, deleteProduct, resetProducts } = useProducts();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);
  const toast = useRef<Toast>(null);

  const handleAdd = () => {
    setSelectedProduct(null);
    setShowForm(true);
  };

  const handleEdit = (product: Product) => {
    setSelectedProduct(product);
    setShowForm(true);
  };

  const handleDelete = (product: Product) => {
    confirmDialog({
      message: `Дали сте сигурни дека сакате да го избришете "${product.name}"?`,
      header: 'Потврда на бришење',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Да',
      rejectLabel: 'Не',
      accept: () => {
        deleteProduct(product.id);
        toast.current?.show({
          severity: 'success',
          summary: 'Успешно',
          detail: 'Производот е избришан',
          life: 3000
        });
      },
    });
  };

  const handleSave = (productData: Omit<Product, 'id'> | Product) => {
    if ('id' in productData) {
      updateProduct(productData.id, productData);
      toast.current?.show({
        severity: 'success',
        summary: 'Успешно',
        detail: 'Производот е изменет',
        life: 3000
      });
    } else {
      addProduct(productData);
      toast.current?.show({
        severity: 'success',
        summary: 'Успешно',
        detail: 'Производот е додаден',
        life: 3000
      });
    }
  };

  const handleReset = () => {
    confirmDialog({
      message: 'Дали сте сигурни дека сакате да ги вратите почетните производи? Сите промени ќе бидат изгубени.',
      header: 'Ресетирај производи',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Да',
      rejectLabel: 'Не',
      accept: () => {
        resetProducts();
        toast.current?.show({
          severity: 'info',
          summary: 'Ресетирано',
          detail: 'Производите се вратени на почетна состојба',
          life: 3000
        });
      },
    });
  };

  const imageBodyTemplate = (product: Product) => {
    return (
      <img
        src={product.image}
        alt={product.name}
        className="w-16 h-16 object-cover rounded"
      />
    );
  };

  const priceBodyTemplate = (product: Product) => {
    return <span>{product.price.toLocaleString('mk-MK')} ден</span>;
  };

  const stockBodyTemplate = (product: Product) => {
    return product.inStock ? (
      <Tag severity="success" value="Достапно" icon="pi pi-check" />
    ) : (
      <Tag severity="danger" value="Нема" icon="pi pi-times" />
    );
  };

  const actionsBodyTemplate = (product: Product) => {
    return (
      <div className="flex gap-2">
        <Button
          icon="pi pi-pencil"
          rounded
          outlined
          severity="info"
          onClick={() => handleEdit(product)}
        />
        <Button
          icon="pi pi-trash"
          rounded
          outlined
          severity="danger"
          onClick={() => handleDelete(product)}
        />
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Toast ref={toast} />
      <ConfirmDialog />

      {/* Header */}
      <div className="bg-primary-700 text-white py-6 mb-8">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-4xl font-bold">Админ Панел</h1>
              <p className="text-lg mt-2">Управување со производи</p>
            </div>
            <Link to="/">
              <Button
                label="Кон продавница"
                icon="pi pi-shopping-cart"
                severity="secondary"
              />
            </Link>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4">
        {/* Breadcrumb */}
        <BreadcrumbNav
          items={[
            { label: 'Админ', url: '/admin' }
          ]}
        />

        {/* Actions */}
        <div className="bg-white p-4 rounded-lg shadow-md mb-6 flex justify-between items-center">
          <div className="flex gap-2">
            <Button
              label="Додади производ"
              icon="pi pi-plus"
              onClick={handleAdd}
            />
            <Button
              label="Ресетирај производи"
              icon="pi pi-refresh"
              severity="warning"
              outlined
              onClick={handleReset}
            />
          </div>
          <span className="text-gray-600">
            Вкупно производи: {products.length}
          </span>
        </div>

        {/* DataTable */}
        <div className="bg-white rounded-lg shadow-md p-4">
          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex gap-4 items-center">
                  <Skeleton width="4rem" height="4rem" />
                  <Skeleton width="15rem" height="1.5rem" />
                  <Skeleton width="10rem" height="1.5rem" />
                  <Skeleton width="8rem" height="1.5rem" />
                  <Skeleton width="8rem" height="1.5rem" />
                  <Skeleton width="6rem" height="2rem" />
                  <Skeleton width="6rem" height="2rem" />
                </div>
              ))}
            </div>
          ) : (
            <DataTable
              value={products}
              paginator
              rows={10}
              rowsPerPageOptions={[5, 10, 25, 50]}
              tableStyle={{ minWidth: '50rem' }}
              stripedRows
            >
              <Column
                field="image"
                header="Слика"
                body={imageBodyTemplate}
                style={{ width: '100px' }}
              />
              <Column field="name" header="Име" sortable />
              <Column field="category" header="Категорија" sortable />
              <Column field="brand" header="Бренд" sortable />
              <Column
                field="price"
                header="Цена"
                body={priceBodyTemplate}
                sortable
              />
              <Column
                field="inStock"
                header="Статус"
                body={stockBodyTemplate}
                sortable
              />
              <Column
                header="Акции"
                body={actionsBodyTemplate}
                style={{ width: '150px' }}
              />
            </DataTable>
          )}
        </div>
      </div>

      {/* Product Form Dialog */}
      <ProductForm
        visible={showForm}
        product={selectedProduct}
        onHide={() => setShowForm(false)}
        onSave={handleSave}
      />
    </div>
  );
}
