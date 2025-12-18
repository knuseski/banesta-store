import { useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Tag } from 'primereact/tag';
import { Dialog } from 'primereact/dialog';
import { useState } from 'react';
import { BreadcrumbNav } from '../components/BreadcrumbNav';
import { useCartContext } from '../context/CartContext';
import { useProducts } from '../hooks/useProducts';
import type { Order } from '../types/Cart';

export function OrderHistoryPage() {
  const navigate = useNavigate();
  const { orders } = useCartContext();
  const { products } = useProducts();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const dateBodyTemplate = (order: Order) => {
    return new Date(order.date).toLocaleDateString('mk-MK', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const totalBodyTemplate = (order: Order) => {
    return <span className="font-semibold">{order.total.toLocaleString('mk-MK')} ден</span>;
  };

  const statusBodyTemplate = (order: Order) => {
    const severityMap = {
      pending: 'warning',
      processing: 'info',
      completed: 'success',
      cancelled: 'danger'
    };

    const labelMap = {
      pending: 'Чека',
      processing: 'Во обработка',
      completed: 'Завршена',
      cancelled: 'Откажана'
    };

    return (
      <Tag
        value={labelMap[order.status]}
        severity={severityMap[order.status] as any}
      />
    );
  };

  const actionsBodyTemplate = (order: Order) => {
    return (
      <Button
        label="Детали"
        icon="pi pi-eye"
        onClick={() => setSelectedOrder(order)}
        size="small"
      />
    );
  };

  const getOrderItems = (order: Order) => {
    return order.items.map(item => ({
      ...item,
      product: products.find(p => p.id === item.productId)!
    })).filter(item => item.product);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-primary-700 text-white py-6 mb-8">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-4xl font-bold">Мои нарачки</h1>
              <p className="text-lg mt-2">Историја на нарачки</p>
            </div>
            <Button
              label="Назад кон продавница"
              icon="pi pi-arrow-left"
              severity="secondary"
              onClick={() => navigate('/')}
            />
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 pb-8">
        {/* Breadcrumb */}
        <BreadcrumbNav
          items={[
            { label: 'Нарачки', url: '/orders' }
          ]}
        />

        {orders.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <i className="pi pi-shopping-bag text-6xl text-gray-300 mb-4"></i>
            <h2 className="text-2xl font-bold mb-2">Немате нарачки</h2>
            <p className="text-gray-600 mb-4">Започнете со купување за да ги видите вашите нарачки тука</p>
            <Button
              label="Продолжи со купување"
              icon="pi pi-shopping-cart"
              onClick={() => navigate('/')}
            />
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-md">
            <DataTable
              value={orders}
              paginator
              rows={10}
              rowsPerPageOptions={[5, 10, 25]}
              stripedRows
            >
              <Column
                field="orderNumber"
                header="Број на нарачка"
                sortable
                style={{ fontWeight: 'bold' }}
              />
              <Column
                field="date"
                header="Датум"
                body={dateBodyTemplate}
                sortable
              />
              <Column
                field="items.length"
                header="Производи"
                body={(order) => `${order.items.length} производи`}
              />
              <Column
                field="total"
                header="Вкупно"
                body={totalBodyTemplate}
                sortable
              />
              <Column
                field="status"
                header="Статус"
                body={statusBodyTemplate}
                sortable
              />
              <Column
                header="Акции"
                body={actionsBodyTemplate}
                style={{ width: '120px' }}
              />
            </DataTable>
          </div>
        )}
      </div>

      {/* Order Details Dialog */}
      {selectedOrder && (
        <Dialog
          header={`Нарачка #${selectedOrder.orderNumber}`}
          visible={selectedOrder !== null}
          style={{ width: '50vw' }}
          breakpoints={{ '960px': '75vw', '641px': '95vw' }}
          onHide={() => setSelectedOrder(null)}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold mb-2">Контакт информации</h4>
                <p>{selectedOrder.customerInfo.firstName} {selectedOrder.customerInfo.lastName}</p>
                <p className="text-sm text-gray-600">{selectedOrder.customerInfo.email}</p>
                <p className="text-sm text-gray-600">{selectedOrder.customerInfo.phone}</p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Адреса за достава</h4>
                <p>{selectedOrder.shippingInfo.address}</p>
                <p className="text-sm text-gray-600">{selectedOrder.shippingInfo.city}, {selectedOrder.shippingInfo.postalCode}</p>
                <p className="text-sm text-gray-600">{selectedOrder.shippingInfo.country}</p>
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-3">Производи</h4>
              <div className="space-y-3">
                {getOrderItems(selectedOrder).map(item => (
                  <div key={item.productId} className="flex gap-3 bg-gray-50 p-3 rounded">
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-16 h-16 object-cover rounded"
                    />
                    <div className="flex-1">
                      <p className="font-medium">{item.product.name}</p>
                      <p className="text-sm text-gray-600">Количина: {item.quantity}</p>
                      <p className="font-semibold text-primary-700">
                        {(item.product.price * item.quantity).toLocaleString('mk-MK')} ден
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t pt-4">
              <div className="flex justify-between text-xl font-bold">
                <span>Вкупно:</span>
                <span className="text-primary-700">{selectedOrder.total.toLocaleString('mk-MK')} ден</span>
              </div>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
