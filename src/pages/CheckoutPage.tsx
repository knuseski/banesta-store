import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Steps } from 'primereact/steps';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { InputMask } from 'primereact/inputmask';
import { Toast } from 'primereact/toast';
import { BreadcrumbNav } from '../components/BreadcrumbNav';
import { useCartContext } from '../context/CartContext';
import { useProducts } from '../hooks/useProducts';
import type { CustomerInfo, ShippingInfo, PaymentInfo } from '../types/Cart';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { cart, createOrder } = useCartContext();
  const { products } = useProducts();
  const toast = useRef<Toast>(null);

  const [activeStep, setActiveStep] = useState(0);
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
  });

  const [shippingInfo, setShippingInfo] = useState<ShippingInfo>({
    address: '',
    city: '',
    postalCode: '',
    country: 'Македонија',
    notes: '',
  });

  const [paymentInfo, setPaymentInfo] = useState<PaymentInfo>({
    cardNumber: '',
    cardHolder: '',
    expiryDate: '',
    cvv: '',
  });

  const steps = [
    { label: 'Контакт информации' },
    { label: 'Адреса за достава' },
    { label: 'Плаќање' },
    { label: 'Преглед' },
  ];

  const cartItems = cart.map(item => ({
    ...item,
    product: products.find(p => p.id === item.productId)!,
  })).filter(item => item.product);

  const total = cartItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const validateCustomerInfo = () => {
    if (!customerInfo.firstName || !customerInfo.lastName || !customerInfo.email || !customerInfo.phone) {
      toast.current?.show({
        severity: 'error',
        summary: 'Грешка',
        detail: 'Ве молиме пополнете ги сите полиња',
        life: 3000
      });
      return false;
    }
    return true;
  };

  const validateShippingInfo = () => {
    if (!shippingInfo.address || !shippingInfo.city || !shippingInfo.postalCode) {
      toast.current?.show({
        severity: 'error',
        summary: 'Грешка',
        detail: 'Ве молиме пополнете ги сите полиња',
        life: 3000
      });
      return false;
    }
    return true;
  };

  const validatePaymentInfo = () => {
    if (!paymentInfo.cardNumber || !paymentInfo.cardHolder || !paymentInfo.expiryDate || !paymentInfo.cvv) {
      toast.current?.show({
        severity: 'error',
        summary: 'Грешка',
        detail: 'Ве молиме пополнете ги сите полиња',
        life: 3000
      });
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (activeStep === 0 && !validateCustomerInfo()) return;
    if (activeStep === 1 && !validateShippingInfo()) return;
    if (activeStep === 2 && !validatePaymentInfo()) return;

    setActiveStep(prev => prev + 1);
  };

  const handleBack = () => {
    setActiveStep(prev => prev - 1);
  };

  const handlePlaceOrder = () => {
    // Decrease stock quantities
    cartItems.forEach(item => {
      const currentProduct = products.find(p => p.id === item.productId);
      if (currentProduct) {
        // For this demo, we're just creating the order
        // In real app, you'd decrease actual stock quantities
      }
    });

    // Create order
    const order = createOrder(customerInfo, shippingInfo, total);

    toast.current?.show({
      severity: 'success',
      summary: 'Успешно',
      detail: `Вашата нарачка #${order.orderNumber} е успешно креирана!`,
      life: 5000
    });

    setTimeout(() => {
      navigate('/orders');
    }, 2000);
  };

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <i className="pi pi-shopping-cart text-6xl text-gray-300 mb-4"></i>
          <h2 className="text-2xl font-bold mb-2">Вашата кошничка е празна</h2>
          <Button
            label="Продолжи со купување"
            icon="pi pi-arrow-left"
            onClick={() => navigate('/')}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Toast ref={toast} />

      {/* Header */}
      <div className="bg-primary-700 text-white py-6 mb-8">
        <div className="container mx-auto px-4">
          <h1 className="text-4xl font-bold">Наплата</h1>
        </div>
      </div>

      <div className="container mx-auto px-4 pb-8">
        {/* Breadcrumb */}
        <BreadcrumbNav
          items={[
            { label: 'Кошничка' },
            { label: 'Наплата', url: '/checkout' }
          ]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column - Form */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md p-6">
              <Steps
                model={steps}
                activeIndex={activeStep}
                className="mb-6"
                readOnly
              />

              {/* Step 1: Customer Info */}
              {activeStep === 0 && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold mb-4">Контакт информации</h2>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block mb-2 font-medium">Име</label>
                      <InputText
                        value={customerInfo.firstName}
                        onChange={(e) => setCustomerInfo({ ...customerInfo, firstName: e.target.value })}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="block mb-2 font-medium">Презиме</label>
                      <InputText
                        value={customerInfo.lastName}
                        onChange={(e) => setCustomerInfo({ ...customerInfo, lastName: e.target.value })}
                        className="w-full"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block mb-2 font-medium">Email</label>
                    <InputText
                      type="email"
                      value={customerInfo.email}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, email: e.target.value })}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block mb-2 font-medium">Телефон</label>
                    <InputMask
                      mask="999-999-999"
                      value={customerInfo.phone}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.value || '' })}
                      className="w-full"
                    />
                  </div>
                </div>
              )}

              {/* Step 2: Shipping Info */}
              {activeStep === 1 && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold mb-4">Адреса за достава</h2>
                  <div>
                    <label className="block mb-2 font-medium">Адреса</label>
                    <InputText
                      value={shippingInfo.address}
                      onChange={(e) => setShippingInfo({ ...shippingInfo, address: e.target.value })}
                      className="w-full"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block mb-2 font-medium">Град</label>
                      <InputText
                        value={shippingInfo.city}
                        onChange={(e) => setShippingInfo({ ...shippingInfo, city: e.target.value })}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="block mb-2 font-medium">Поштенски код</label>
                      <InputText
                        value={shippingInfo.postalCode}
                        onChange={(e) => setShippingInfo({ ...shippingInfo, postalCode: e.target.value })}
                        className="w-full"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block mb-2 font-medium">Држава</label>
                    <InputText
                      value={shippingInfo.country}
                      onChange={(e) => setShippingInfo({ ...shippingInfo, country: e.target.value })}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block mb-2 font-medium">Забелешки (опционално)</label>
                    <InputTextarea
                      value={shippingInfo.notes}
                      onChange={(e) => setShippingInfo({ ...shippingInfo, notes: e.target.value })}
                      className="w-full"
                      rows={3}
                    />
                  </div>
                </div>
              )}

              {/* Step 3: Payment Info */}
              {activeStep === 2 && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-bold mb-4">Информации за плаќање</h2>
                  <div>
                    <label className="block mb-2 font-medium">Број на картичка</label>
                    <InputMask
                      mask="9999-9999-9999-9999"
                      value={paymentInfo.cardNumber}
                      onChange={(e) => setPaymentInfo({ ...paymentInfo, cardNumber: e.value || '' })}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block mb-2 font-medium">Име на сопственик</label>
                    <InputText
                      value={paymentInfo.cardHolder}
                      onChange={(e) => setPaymentInfo({ ...paymentInfo, cardHolder: e.target.value })}
                      className="w-full"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block mb-2 font-medium">Датум на истек</label>
                      <InputMask
                        mask="99/99"
                        value={paymentInfo.expiryDate}
                        onChange={(e) => setPaymentInfo({ ...paymentInfo, expiryDate: e.value || '' })}
                        className="w-full"
                        placeholder="MM/YY"
                      />
                    </div>
                    <div>
                      <label className="block mb-2 font-medium">CVV</label>
                      <InputMask
                        mask="999"
                        value={paymentInfo.cvv}
                        onChange={(e) => setPaymentInfo({ ...paymentInfo, cvv: e.value || '' })}
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 4: Review */}
              {activeStep === 3 && (
                <div className="space-y-6">
                  <h2 className="text-2xl font-bold mb-4">Преглед на нарачка</h2>

                  <div>
                    <h3 className="font-semibold mb-2">Контакт информации</h3>
                    <p>{customerInfo.firstName} {customerInfo.lastName}</p>
                    <p>{customerInfo.email}</p>
                    <p>{customerInfo.phone}</p>
                  </div>

                  <div>
                    <h3 className="font-semibold mb-2">Адреса за достава</h3>
                    <p>{shippingInfo.address}</p>
                    <p>{shippingInfo.city}, {shippingInfo.postalCode}</p>
                    <p>{shippingInfo.country}</p>
                    {shippingInfo.notes && <p className="text-gray-600 text-sm mt-2">Забелешки: {shippingInfo.notes}</p>}
                  </div>

                  <div>
                    <h3 className="font-semibold mb-2">Производи</h3>
                    <div className="space-y-2">
                      {cartItems.map(item => (
                        <div key={item.productId} className="flex justify-between text-sm">
                          <span>{item.product.name} x{item.quantity}</span>
                          <span>{(item.product.price * item.quantity).toLocaleString('mk-MK')} ден</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex justify-between mt-6 pt-6 border-t">
                <Button
                  label="Назад"
                  icon="pi pi-arrow-left"
                  onClick={handleBack}
                  disabled={activeStep === 0}
                  severity="secondary"
                />
                {activeStep < 3 ? (
                  <Button
                    label="Следно"
                    icon="pi pi-arrow-right"
                    iconPos="right"
                    onClick={handleNext}
                  />
                ) : (
                  <Button
                    label="Нарачај"
                    icon="pi pi-check"
                    onClick={handlePlaceOrder}
                    severity="success"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Right column - Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-6 sticky top-4">
              <h3 className="text-xl font-bold mb-4">Резиме на нарачка</h3>
              <div className="space-y-3 mb-4">
                {cartItems.map(item => (
                  <div key={item.productId} className="flex gap-3">
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-16 h-16 object-cover rounded"
                    />
                    <div className="flex-1">
                      <p className="font-medium text-sm">{item.product.name}</p>
                      <p className="text-gray-600 text-sm">Количина: {item.quantity}</p>
                      <p className="font-semibold text-sm">
                        {(item.product.price * item.quantity).toLocaleString('mk-MK')} ден
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between">
                  <span>Подвкупно:</span>
                  <span>{total.toLocaleString('mk-MK')} ден</span>
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Достава:</span>
                  <span>Бесплатна</span>
                </div>
                <div className="flex justify-between text-xl font-bold text-primary-700 pt-2 border-t">
                  <span>Вкупно:</span>
                  <span>{total.toLocaleString('mk-MK')} ден</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
