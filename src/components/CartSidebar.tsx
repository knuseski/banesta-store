import { Sidebar } from 'primereact/sidebar';
import { Button } from 'primereact/button';
import { InputNumber } from 'primereact/inputnumber';
import { Divider } from 'primereact/divider';
import { useNavigate } from 'react-router-dom';
import { useCartContext } from '../context/CartContext';
import { useProducts } from '../hooks/useProducts';

interface CartSidebarProps {
  visible: boolean;
  onHide: () => void;
}

export function CartSidebar({ visible, onHide }: CartSidebarProps) {
  const { cart, updateQuantity, removeFromCart } = useCartContext();
  const { products } = useProducts();
  const navigate = useNavigate();

  const cartItems = cart.map(item => ({
    ...item,
    product: products.find(p => p.id === item.productId)!,
  })).filter(item => item.product);

  const total = cartItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const handleCheckout = () => {
    onHide();
    navigate('/checkout');
  };

  return (
    <Sidebar
      visible={visible}
      onHide={onHide}
      position="right"
      style={{ width: '500px' }}
      header={
        <div className="flex items-center gap-2">
          <i className="pi pi-shopping-cart text-2xl"></i>
          <span className="text-2xl font-bold">Кошничка</span>
        </div>
      }
    >
      {cartItems.length === 0 ? (
        <div className="text-center py-12">
          <i className="pi pi-shopping-cart text-6xl text-gray-300 mb-4"></i>
          <p className="text-xl text-gray-500">Вашата кошничка е празна</p>
        </div>
      ) : (
        <div className="flex flex-col h-full">
          <div className="flex-1 overflow-auto">
            <div className="space-y-4">
              {cartItems.map(item => (
                <div key={item.productId} className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex gap-3">
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-20 h-20 object-cover rounded"
                    />
                    <div className="flex-1">
                      <h4 className="font-semibold text-sm mb-1">
                        {item.product.name}
                      </h4>
                      <p className="text-gray-600 text-sm mb-2">
                        {item.product.brand}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-primary-700">
                          {item.product.price.toLocaleString('mk-MK')} ден
                        </span>
                        <div className="flex items-center gap-1">
                          <InputNumber
                            value={item.quantity}
                            onValueChange={(e) =>
                              updateQuantity(item.productId, e.value || 1)
                            }
                            showButtons
                            buttonLayout="horizontal"
                            min={1}
                            max={99}
                            inputClassName="w-8 text-center w-[50px]"
                            decrementButtonClassName="p-button-sm"
                            incrementButtonClassName="p-button-sm"
                          />
                          <Button
                            icon="pi pi-trash"
                            rounded
                            text
                            size="small"
                            severity="danger"
                            onClick={() => removeFromCart(item.productId)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="text-right mt-2 text-sm text-gray-600">
                    Вкупно: {(item.product.price * item.quantity).toLocaleString('mk-MK')} ден
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t pt-4 mt-4">
            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-lg">
                <span>Подвкупно:</span>
                <span>{total.toLocaleString('mk-MK')} ден</span>
              </div>
              <div className="flex justify-between text-sm text-gray-600">
                <span>Достава:</span>
                <span>Бесплатна</span>
              </div>
              <Divider />
              <div className="flex justify-between text-xl font-bold text-primary-700">
                <span>Вкупно:</span>
                <span>{total.toLocaleString('mk-MK')} ден</span>
              </div>
            </div>

            <Button
              label="Продолжи кон наплата"
              icon="pi pi-arrow-right"
              iconPos="right"
              className="w-full"
              size="large"
              onClick={handleCheckout}
            />
          </div>
        </div>
      )}
    </Sidebar>
  );
}
