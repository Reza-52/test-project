import React, { useEffect, useState } from 'react';
import { ArrowLeft, CreditCard, Truck, Shield, ArrowRight } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { Order, Product } from '../types';
import { mockOrders } from '../data/mockData';
import { bangladeshLocations, District } from '../data/bangladeshLocations';

interface TelegramSettings {
  botToken: string;
  chatIds: string[];
}

interface SiteSettings {
  telegram?: TelegramSettings;
}

interface CheckoutProps {
  onBack: () => void;
  onSuccess: () => void;
  buyNowProduct?: Product | null;
}

const Popup = ({ message, onClose }: { message: string; onClose: () => void }) => (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
    <div className="bg-white p-8 rounded-lg shadow-xl relative max-w-sm w-full text-center">
      <button
        onClick={onClose}
        className="absolute top-2 right-2 text-gray-500 hover:text-gray-800 text-2xl font-bold"
        aria-label="Close"
      >
        ×
      </button>
      <p className="text-lg font-medium">{message}</p>
    </div>
  </div>
);

export function Checkout({ onBack, onSuccess, buyNowProduct }: CheckoutProps) {
  const { items, clearCart } = useCart();
  const { user } = useAuth();
  const { t } = useLanguage();
  const [orders, setOrders] = useLocalStorage<Order[]>('admin-orders', mockOrders);

  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    division: '',
    district: '',
    upazila: '',
    detailsAddress: '',
    paymentMethod: 'Cash On Delivery',
    paymentNumber: '',
  });
  const [currentStep, setCurrentStep] = useState(1);
  const [isPopupVisible, setPopupVisible] = useState(false);
  const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false);
  const successSoundRef = React.useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    return () => {
      if (successSoundRef.current) {
        successSoundRef.current.pause();
      }
    };
  }, []);

  // 👉 Step navigation
  const handleNextStep = () => {
    if (isShippingFormValid()) {
      setCurrentStep(2);
    } else {
      alert(t('message.fillAllFields'));
    }
  };

  const handleBackStep = () => {
    setCurrentStep(1);
  };

  const showConfirmationModal = () => {
    setIsConfirmationModalOpen(true);
    if (successSoundRef.current) {
      successSoundRef.current.currentTime = 0;
      successSoundRef.current.play().catch((error) => console.error("Audio play failed:", error));
    }
  };

  const closeConfirmationModal = () => {
    setIsConfirmationModalOpen(false);
    if (!buyNowProduct) clearCart();
    onSuccess();
  };

  const getAvailableDistricts = (): District[] => {
    if (!formData.division) return [];
    const selectedDivision = bangladeshLocations.find((div) => div.name === formData.division);
    return selectedDivision ? selectedDivision.districts : [];
  };

  const getAvailableUpazilas = () => {
    if (!formData.district) return [];
    const availableDistricts = getAvailableDistricts();
    const selectedDistrict = availableDistricts.find((dist) => dist.name === formData.district);
    return selectedDistrict ? selectedDistrict.upazilas : [];
  };

  const checkoutItems = buyNowProduct
    ? [{ id: Date.now().toString(), product: buyNowProduct, quantity: buyNowProduct.selectedQuantity || 1 }]
    : Array.isArray(items) ? items : [];

  const checkoutTotal = buyNowProduct
    ? buyNowProduct.price * (buyNowProduct.selectedQuantity || 1)
    : items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const getShippingCost = () => {
    const selectedUpazila = formData.upazila?.trim();
    if (!formData.division || !formData.district || !selectedUpazila) return 0;
    if (formData.district === 'Dhaka') return 60;
    return 120;
  };

  const shippingCost = getShippingCost();
  const finalTotal = checkoutTotal + shippingCost;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const newData = { ...prev, [name]: value };
      if (name === 'division') {
        newData.district = '';
        newData.upazila = '';
      } else if (name === 'district') {
        newData.upazila = '';
      }
      return newData;
    });
  };

  const isShippingFormValid = () => {
    return [
      formData.name,
      formData.phone,
      formData.division,
      formData.district,
      formData.detailsAddress,
      formData.district === 'Dhaka' || formData.upazila,
    ].every(Boolean);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isShippingFormValid()) {
      alert(t('message.fillAllFields'));
      return;
    }

    setIsPlacingOrder(true);

    const newOrder: Order = {
      id: Date.now().toString(),
      userId: user?.id || 'guest',
      items: checkoutItems,
      total: finalTotal,
      status: 'pending',
      createdAt: new Date().toISOString(),
      shippingAddress: {
        name: formData.name,
        address:
          formData.district === 'Dhaka'
            ? `${formData.detailsAddress}, ${formData.district}, ${formData.division}`
            : `${formData.detailsAddress}, ${formData.upazila}, ${formData.district}, ${formData.division}`,
        city: formData.district,
        postalCode: '1000',
        phone: formData.phone,
      },
    };

    try {
      const existingOrders = JSON.parse(localStorage.getItem('admin-orders') || '[]');
      const updatedOrders = [newOrder, ...existingOrders];
      localStorage.setItem('admin-orders', JSON.stringify(updatedOrders));
      setOrders(updatedOrders);

      // ✅ Telegram settings with fallback
      const siteSettings = JSON.parse(localStorage.getItem('site-settings') || '{}') as SiteSettings;
      const telegramSettings: TelegramSettings = {
        botToken: siteSettings?.telegram?.botToken?.trim() || import.meta.env.VITE_TELEGRAM_BOT_TOKEN || '',
        chatIds:
          siteSettings?.telegram?.chatIds?.length && siteSettings.telegram.chatIds.filter(Boolean).length > 0
            ? siteSettings.telegram.chatIds
            : [import.meta.env.VITE_TELEGRAM_CHAT_ID].filter(Boolean),
      };

      console.log("📩 Using Telegram settings:", telegramSettings);

      const message = `
🛒 *New Order Received!*
👤 Name: ${formData.name}
📞 Phone: ${formData.phone}
📍 Address: ${newOrder.shippingAddress.address}
💳 Payment: ${formData.paymentMethod}${formData.paymentNumber ? ` (${formData.paymentNumber})` : ''}
📦 Items:
${checkoutItems.map((item) => `• ${item.product.name} (x${item.quantity}) - ৳${item.product.price * item.quantity}`).join('\n')}
💰 Total: ৳${finalTotal}
      `;

      if (!telegramSettings.botToken || telegramSettings.chatIds.length === 0) {
        console.warn('⚠️ Telegram bot configuration missing. Order saved locally only.');
        setTimeout(() => {
          showConfirmationModal();
          setIsPlacingOrder(false);
        }, 1500);
        return;
      }

      const telegramUrl = `https://api.telegram.org/bot${telegramSettings.botToken}/sendMessage`;
      const sendPromises = telegramSettings.chatIds.map((chatId) =>
        fetch(telegramUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: message,
            parse_mode: 'Markdown',
          }),
        })
      );

      await Promise.all(sendPromises);

      setTimeout(() => {
        showConfirmationModal();
        setIsPlacingOrder(false);
      }, 1500);
    } catch (error) {
      console.error('❌ Order submission failed:', error);
      alert('An error occurred while placing your order. Please try again.');
      setIsPlacingOrder(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Success sound */}
      <audio ref={successSoundRef} src="/success.mp3" preload="auto" />

      {isPopupVisible && (
        <Popup
          message="Fill up payment information"
          onClose={() => setPopupVisible(false)}
        />
      )}

      <button onClick={onBack} className="flex items-center mb-6 text-gray-600 hover:text-gray-900">
        <ArrowLeft className="h-5 w-5 mr-2" /> {t('checkout.backToCart')}
      </button>

      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-4">{t('checkout.title')}</h1>

        <div className="flex items-center space-x-4 mb-6">
          <div className={`flex items-center space-x-2 ${currentStep >= 1 ? 'text-blue-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              currentStep >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
            }`}>
              1
            </div>
            <span className="font-medium">Shipping Address</span>
          </div>
          <div className="flex-1 h-px bg-gray-300"></div>
          <div className={`flex items-center space-x-2 ${currentStep >= 2 ? 'text-blue-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              currentStep >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
            }`}>
              2
            </div>
            <span className="font-medium">Payment & Review</span>
          </div>
        </div>
      </div>

      {currentStep === 1 && (
        <div className="max-w-2xl mx-auto">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-xl font-semibold mb-4">{t('checkout.shippingAddress')}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                name="name"
                placeholder={t('form.name')}
                value={formData.name}
                onChange={handleInputChange}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
              <input
                type="tel"
                name="phone"
                placeholder={t('form.phone')}
                value={formData.phone}
                onChange={handleInputChange}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
              <select
                name="division"
                value={formData.division}
                onChange={handleInputChange}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">{t('form.division')}</option>
                {bangladeshLocations.map((division) => (
                  <option key={division.name} value={division.name}>
                    {division.name}
                  </option>
                ))}
              </select>
                            <select
                name="district"
                value={formData.district}
                onChange={handleInputChange}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={!formData.division}
                required
              >
                <option value="">{t('form.district')}</option>
                {getAvailableDistricts().map((district) => (
                  <option key={district.name} value={district.name}>
                    {district.name}
                  </option>
                ))}
              </select>

              {/* Upazila select is now always rendered */}
              <select
                name="upazila"
                value={formData.upazila}
                onChange={handleInputChange}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                // It will be disabled if no district is selected, or if it's Dhaka and no upazila is selected yet.
                disabled={!formData.district}
                // It's only required if the district is not Dhaka.
                required={formData.district !== 'Dhaka'}
              >
                <option value="">{t('form.upazila')}</option>
                {getAvailableUpazilas().map((upazila) => (
                  <option key={upazila.name} value={upazila.name}>
                    {upazila.name}
                  </option>
                ))}
              </select>

              <textarea
                name="detailsAddress"
                placeholder={t('form.detailsAddress')}
                value={formData.detailsAddress}
                onChange={handleInputChange}
                className="md:col-span-2 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={3}
                required
              />
            </div>

            <div className="mt-6">
              <button
                type="button"
                onClick={handleNextStep}
                disabled={!isShippingFormValid()}
                className={`w-full flex items-center justify-center space-x-2 py-3 px-4 rounded-lg font-medium transition-colors ${
                  isShippingFormValid()
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                <span>Next</span>
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {currentStep === 2 && (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <button
              type="button"
              onClick={handleBackStep}
              className="flex items-center space-x-2 text-blue-600 hover:text-blue-800 mb-4"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Shipping Address</span>
            </button>
          <div className="bg-white p-6 rounded-lg shadow-md h-fit">
            <h3 className="text-xl font-semibold mb-4">{t('checkout.orderSummary')}</h3>

            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-2">Shipping Address:</h4>
              <p className="text-sm text-gray-700">{formData.name}</p>
              <p className="text-sm text-gray-700">{formData.phone}</p>
              <p className="text-sm text-gray-700">
                {formData.detailsAddress}, {formData.district === 'Dhaka' ? '' : `${formData.upazila}, `}{formData.district}, {formData.division}
              </p>
            </div>

            <div className="space-y-4 mb-6 max-h-60 overflow-y-auto">
              {checkoutItems.map((item) => (
                <div key={item.id} className="flex items-center space-x-4 p-3 bg-gray-50 rounded-lg">
                  <img
                    src={item.product.images && item.product.images.length > 0 ? item.product.images[0] : 'https://images.pexels.com/photos/298863/pexels-photo-298863.jpeg?auto=compress&cs=tinysrgb&w=400'}
                    alt={item.product.name}
                    className="h-16 w-16 object-cover rounded-lg"
                    onError={(e) => {
                      e.currentTarget.src = 'https://images.pexels.com/photos/298863/pexels-photo-298863.jpeg?auto=compress&cs=tinysrgb&w=400';
                    }}
                  />
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">{item.product.name}</h4>
                    <p className="text-sm text-gray-600">Quantity: {item.quantity}</p>
                    <p className="text-sm text-gray-600">৳ {Math.round(item.product.price)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">৳ {Math.round(item.product.price * item.quantity)}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t pt-4 space-y-2">
              <div className="flex justify-between">
                <span>{t('checkout.subtotal')}:</span>
                <span>৳ {Math.round(checkoutTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>{t('checkout.shipping')}:</span>
                <span>৳ {shippingCost}</span>
              </div>
              <div className="flex justify-between text-lg font-semibold border-t pt-2">
                <span>{t('checkout.total')}:</span>
                <span>৳ {Math.round(finalTotal)}</span>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <Truck className="h-4 w-4 text-green-600" />
                <span>{t('common.freeShipping')}</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <Shield className="h-4 w-4 text-blue-600" />
                <span>{t('common.secureCheckout')}</span>
              </div>
            </div>
          </div>

            <div className="bg-white p-6 rounded-lg shadow-md">
  <h3 className="text-xl font-semibold mb-4 flex items-center">
    <CreditCard className="h-5 w-5 mr-2" />
    {t('checkout.paymentInfo')}
  </h3>

  <div className="space-y-4">
    <div className="flex items-center space-x-3">
      <input
        type="radio"
        id="cod"
        name="paymentMethod"
        value="Cash On Delivery"
        checked={formData.paymentMethod === 'Cash On Delivery'}
        onChange={handleInputChange}
        className="w-4 h-4 text-blue-600"
      />
      <label htmlFor="cod" className="text-gray-700">Cash On Delivery</label>
    </div>

    <div className="space-y-2">
      <div className="flex items-center space-x-3">
        <input
          type="radio"
          id="bkash"
          name="paymentMethod"
          value="Pay with BKash"
          checked={formData.paymentMethod === 'Pay with BKash'}
          onChange={handleInputChange}
          className="w-4 h-4 text-blue-600"
        />
        <label htmlFor="bkash" className="text-gray-700">Pay with BKash</label>
      </div>
      {formData.paymentMethod === 'Pay with BKash' && (
        <div className="ml-7">
          <input
            type="tel"
            name="paymentNumber"
            value={formData.paymentNumber}
            onChange={handleInputChange}
            placeholder="Enter Your Bkash Number"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>
      )}
    </div>

    <div className="space-y-2">
      <div className="flex items-center space-x-3">
        <input
          type="radio"
          id="nagad"
          name="paymentMethod"
          value="Pay with Nagad"
          checked={formData.paymentMethod === 'Pay with Nagad'}
          onChange={handleInputChange}
          className="w-4 h-4 text-blue-600"
        />
        <label htmlFor="nagad" className="text-gray-700">Pay with Nagad</label>
      </div>
      {formData.paymentMethod === 'Pay with Nagad' && (
        <div className="ml-7">
          <input
            type="tel"
            name="paymentNumber"
            value={formData.paymentNumber}
            onChange={handleInputChange}
            placeholder="Enter Your Nagad Number"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>
      )}
    </div>

    <div className="space-y-2">
      <div className="flex items-center space-x-3">
        <input
          type="radio"
          id="upay"
          name="paymentMethod"
          value="Pay with Upay"
          checked={formData.paymentMethod === 'Pay with Upay'}
          onChange={handleInputChange}
          className="w-4 h-4 text-blue-600"
        />
        <label htmlFor="upay" className="text-gray-700">Pay with Upay</label>
      </div>
      {formData.paymentMethod === 'Pay with Upay' && (
        <div className="ml-7">
          <input
            type="tel"
            name="paymentNumber"
            value={formData.paymentNumber}
            onChange={handleInputChange}
            placeholder="Enter Your Upay Number"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>
      )}
    </div>

  </div>

  <button
    type="submit"
    className="w-full mt-6 py-3 px-4 rounded-lg font-medium transition-colors bg-blue-600 text-white hover:bg-blue-700"
    disabled={isPlacingOrder}
  >
    {isPlacingOrder ? 'Placing Order...' : t('checkout.completeOrder')}
  </button>
</div>

          </div>
        </form>
      )}

      {isConfirmationModalOpen && (
        <div className="modal-overlay" id="modalOverlay" style={{ display: 'flex' }}>
          <div className="modal">
            <div className="success-icon">✔️</div>
            <h1>Order Confirmed!</h1>
            <p>পণ্য ক্রয়ের জন্য ধন্যবাদ। শীঘ্রই অর্ডার নিশ্চিতকরণের জন্য আপনাকে কল করা হবে।</p>
            <button onClick={closeConfirmationModal}>Ok</button>
          </div>
        </div>
      )}

      <style jsx global>{`
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0, 0, 0, 0.5);
          display: none; /* Hidden by default */
          justify-content: center;
          align-items: center;
          z-index: 9999;
        }

        .modal {
          background: white;
          padding: 30px;
          border-radius: 10px;
          max-width: 400px;
          width: 90%;
          text-align: center;
          position: relative;
          border: 4px solid transparent;
          animation: fadeIn 0.6s ease, borderAnimation 4s linear infinite;
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }

        @keyframes borderAnimation {
          0%   { border-color: #4CAF50; box-shadow: 0 0 10px #4CAF50; }
          25%  { border-color: #00BCD4; box-shadow: 0 0 10px #00BCD4; }
          50%  { border-color: #FF9800; box-shadow: 0 0 10px #FF9800; }
          75%  { border-color: #E91E63; box-shadow: 0 0 10px #E91E63; }
          100% { border-color: #4CAF50; box-shadow: 0 0 10px #4CAF50; }
        }

        .success-icon {
          font-size: 48px;
          color: #4CAF50;
          animation: popIn 0.5s ease;
        }

        @keyframes popIn {
          from { transform: scale(0); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }

        .modal h1 {
          color: #4CAF50;
          margin: 10px 0;
          font-size: 30px;
        }

        .modal p {
          color: #A800FF; /* Changed color to match example */
          margin-bottom: 20px;
        }

        .modal button {
          background-color: #4CAF50; /* Example button color */
          color: white;
          padding: 10px 20px;
          border: none;
          border-radius: 5px;
          cursor: pointer;
          font-size: 16px;
          transition: background-color 0.3s ease;
        }

        .modal button:hover {
          background-color: #45a049;
        }

        .close-btn {
          position: absolute;
          top: 10px;
          right: 15px;
          font-size: 20px;
          color: #666;
          cursor: pointer;
          background: none;
          border: none;
          padding: 0;
        }

        .close-btn:hover {
          color: #999;
        }
      `}</style>
    </div>
  );
}
