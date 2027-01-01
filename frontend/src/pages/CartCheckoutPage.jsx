import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Trash2,
  Truck,
  ArrowRight,
  Lock,
  RotateCcw,
  CheckCircle2,
  ShoppingBag,
  Tag,
  CreditCard,
  Smartphone,
  Landmark,
  Banknote,
  AlertTriangle,
  QrCode,
} from 'lucide-react';
import HeroBanner from '../components/HeroBanner';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { couponsApi, ordersApi, resolveMediaUrl } from '../api/client';
import { useLayoutModals } from '../components/Layout';

const PAYMENT_OPTIONS = [
  {
    id: 'upi',
    label: 'UPI (GPay, PhonePe, Paytm)',
    sub: 'Scan QR or enter UPI ID',
    icon: Smartphone,
  },
  {
    id: 'card',
    label: 'Credit / Debit Card',
    sub: 'VISA · Mastercard · RuPay',
    icon: CreditCard,
  },
  {
    id: 'netbanking',
    label: 'Net Banking',
    sub: 'All major Indian banks',
    icon: Landmark,
  },
  {
    id: 'cod',
    label: 'Cash on Delivery (COD)',
    sub: 'Pay on doorstep delivery',
    icon: Banknote,
  },
];

const INDIAN_BANKS = [
  'State Bank of India (SBI)',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Punjab National Bank (PNB)',
];

function formatCardNumber(raw) {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiry(raw) {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function CartCheckoutPage() {
  const { user } = useAuth();
  const { openTrackOrder } = useLayoutModals();
  const {
    items,
    itemCount,
    subtotal,
    shippingFee,
    discountAmount,
    total,
    appliedCoupon,
    setAppliedCoupon,
    removeCoupon,
    updateQuantity,
    removeFromCart,
    clearCart,
    validateCartStock,
    showToast,
  } = useCart();

  const [address, setAddress] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    street_address: '',
    area: '',
    city: 'Chennai',
    state: 'Tamil Nadu',
    pincode: '600017',
    address_type: 'home',
  });
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [upiId, setUpiId] = useState('');
  const [showUpiQr, setShowUpiQr] = useState(false);
  const [cardDetails, setCardDetails] = useState({
    number: '',
    expiry: '',
    cvv: '',
    name: user?.full_name || '',
  });
  const [selectedBank, setSelectedBank] = useState(INDIAN_BANKS[0]);

  const [couponInput, setCouponInput] = useState(appliedCoupon?.code || 'NTFIRST500');
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [stockErrors, setStockErrors] = useState([]);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);

  useEffect(() => {
    if (user) {
      setAddress((prev) => ({
        ...prev,
        full_name: prev.full_name || user.full_name || '',
        phone: prev.phone || user.phone || '',
      }));
      setCardDetails((prev) => ({
        ...prev,
        name: prev.name || user.full_name || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    setStockErrors([]);
  }, [items]);

  const addressComplete = Boolean(
    address.full_name.trim() &&
      address.phone.trim() &&
      address.street_address.trim() &&
      address.city.trim() &&
      address.state.trim() &&
      address.pincode.trim()
  );
  const activeStep = placedOrder ? 3 : addressComplete ? 3 : items.length > 0 ? 2 : 1;

  const handleApplyCoupon = async (e) => {
    if (e) e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      showToast('Enter a coupon code to apply.', 'error');
      return;
    }
    if (subtotal <= 0) {
      showToast('Add footwear to your cart before applying a coupon.', 'error');
      return;
    }
    setValidatingCoupon(true);
    try {
      const res = await couponsApi.validate(code, subtotal);
      setAppliedCoupon(res);
      showToast(res.message || `Coupon ${code} applied!`, 'success');
    } catch (err) {
      removeCoupon();
      showToast(err.message || 'Invalid or ineligible coupon code.', 'error');
    } finally {
      setValidatingCoupon(false);
    }
  };

  const validatePaymentInputs = () => {
    if (paymentMethod === 'upi') {
      if (!showUpiQr && upiId.trim() && !upiId.includes('@')) {
        return 'Please enter a valid UPI ID (e.g., name@okaxis) or switch to Scan QR.';
      }
      if (!showUpiQr && !upiId.trim()) {
        return 'Please enter your UPI ID (e.g., name@okaxis) or toggle Scan QR.';
      }
    } else if (paymentMethod === 'card') {
      const digits = cardDetails.number.replace(/\D/g, '');
      if (digits.length < 12) return 'Please enter a valid 16-digit card number.';
      if (!/^\d{2}\/\d{2}$/.test(cardDetails.expiry)) return 'Please enter card expiry as MM/YY.';
      if (cardDetails.cvv.replace(/\D/g, '').length < 3) return 'Please enter a valid 3 or 4 digit CVV.';
      if (!cardDetails.name.trim()) return 'Please enter the cardholder name.';
    } else if (paymentMethod === 'netbanking' && !selectedBank) {
      return 'Please select your bank for Net Banking.';
    }
    return '';
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (items.length === 0) {
      showToast('Your shopping cart is empty.', 'error');
      return;
    }
    if (!addressComplete) {
      showToast('Please complete all required Shipping & Delivery fields.', 'error');
      return;
    }
    const paymentErr = validatePaymentInputs();
    if (paymentErr) {
      showToast(paymentErr, 'error');
      return;
    }

    setPlacingOrder(true);
    setStockErrors([]);
    try {
      // Real-time stock verification via /api/cart/validate/ before atomic checkout
      const stockCheck = await validateCartStock();
      if (stockCheck && !stockCheck.valid) {
        const errs = stockCheck.errors?.length
          ? stockCheck.errors
          : ['Some items in your cart are out of stock or exceed available quantity.'];
        setStockErrors(errs);
        showToast(errs[0], 'error');
        setPlacingOrder(false);
        return;
      }

      const payload = {
        full_name: address.full_name.trim(),
        phone: address.phone.trim(),
        street_address: address.street_address.trim(),
        area: address.area.trim(),
        city: address.city.trim(),
        state: address.state.trim(),
        pincode: address.pincode.trim(),
        address_type: address.address_type,
        payment_method: paymentMethod,
        coupon_code: appliedCoupon?.code || '',
        items: items.map((entry) => ({
          product_id: entry.product.id,
          size: entry.size,
          quantity: entry.quantity,
        })),
      };

      const order = await ordersApi.create(payload);
      setPlacedOrder(order);
      clearCart();
      showToast(`Order ${order.order_number} placed successfully!`, 'success');
    } catch (err) {
      showToast(err.message || 'Could not place order. Please review your details.', 'error');
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="pb-14 space-y-8">
      <HeroBanner
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Cart & Checkout' }]}
        titleOrder="yellow-first"
        titleYellow="CART"
        titleWhite="& CHECKOUT"
        subtitle={
          placedOrder
            ? `ORDER CONFIRMED · ${placedOrder.order_number}`
            : 'SECURE CHECKOUT — Review your selected footwear items, choose your delivery address, and complete your order safely.'
        }
      />

      {/* 3-Step Stepper */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between relative">
          <div className="absolute left-8 right-8 top-4 h-0.5 bg-purple-200 -z-0" />
          {[
            { num: 1, label: '1. Shopping Cart' },
            { num: 2, label: '2. Shipping & Delivery' },
            { num: 3, label: '3. Payment & Order Placement' },
          ].map((step) => {
            const done = activeStep > step.num || Boolean(placedOrder);
            const current = activeStep === step.num && !placedOrder;
            return (
              <div key={step.num} className="relative z-10 flex flex-col items-center gap-2 bg-[#F6F5FA] px-2">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold border-2 transition ${
                    done
                      ? 'bg-[#6D28D9] border-[#6D28D9] text-white'
                      : current
                      ? 'bg-[#FACC15] border-[#FACC15] text-[#160F29] shadow'
                      : 'bg-white border-gray-300 text-gray-400'
                  }`}
                >
                  {done ? <Check className="w-4 h-4" /> : step.num}
                </div>
                <span
                  className={`text-[11px] sm:text-xs font-bold text-center ${
                    done || current ? 'text-[#160F29]' : 'text-gray-400'
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {placedOrder ? (
          /* Order Confirmation Screen */
          <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-purple-100 shadow-card p-6 sm:p-10 space-y-6">
            <div className="text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <span className="inline-block px-3 py-1 rounded-full bg-purple-100 text-[#6D28D9] text-xs font-extrabold uppercase tracking-wider">
                Order Confirmed
              </span>
              <h2 className="font-display font-black text-2xl sm:text-3xl text-[#160F29]">
                Thank You, {placedOrder.full_name}!
              </h2>
              <p className="text-sm text-gray-600">
                Your order{' '}
                <strong className="text-[#6D28D9] font-extrabold">{placedOrder.order_number}</strong>{' '}
                has been placed and our Ambur dispatch team is preparing your footwear.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#F6F5FA] rounded-2xl p-4 border border-purple-100 text-xs">
              <div>
                <p className="text-gray-500 uppercase font-bold">Order Number</p>
                <p className="font-display font-extrabold text-base text-[#160F29]">
                  {placedOrder.order_number}
                </p>
              </div>
              <div>
                <p className="text-gray-500 uppercase font-bold">Status & Payment</p>
                <p className="font-bold text-[#6D28D9] uppercase">
                  {placedOrder.status} · {placedOrder.payment_method}
                </p>
              </div>
              <div>
                <p className="text-gray-500 uppercase font-bold">Total Paid</p>
                <p className="font-display font-extrabold text-base text-[#160F29]">
                  ₹{Number(placedOrder.total_amount).toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Ordered Items
              </h3>
              <div className="divide-y divide-gray-100 border border-purple-100 rounded-2xl overflow-hidden">
                {(placedOrder.items || []).map((item) => (
                  <div key={item.id} className="flex items-center gap-4 p-3.5 bg-white">
                    <img
                      src={resolveMediaUrl(item.image_url)}
                      alt={item.product_name}
                      className="w-14 h-14 rounded-xl bg-[#F6F5FA] object-contain p-1.5"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm text-[#160F29] truncate">{item.product_name}</p>
                      <p className="text-xs text-gray-500">
                        Size: {item.size} · Qty: {item.quantity}
                      </p>
                    </div>
                    <span className="font-display font-extrabold text-sm text-[#160F29]">
                      ₹{Number(item.line_total).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => openTrackOrder(placedOrder.order_number)}
                className="px-6 py-3 rounded-full bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition"
              >
                <span>Track Order Live</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                to="/shop"
                className="px-6 py-3 rounded-full bg-[#FACC15] hover:bg-[#F5B818] text-[#160F29] font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 transition"
              >
                <span>Continue Shopping</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : items.length === 0 ? (
          /* Empty Cart State */
          <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-purple-100 shadow-card p-10 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-purple-50 text-[#6D28D9] flex items-center justify-center mx-auto">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h2 className="font-display font-extrabold text-2xl text-[#160F29]">
              Your Shopping Cart is Empty
            </h2>
            <p className="text-sm text-gray-500 max-w-md mx-auto">
              Looks like you haven’t added any NT Footwear pairs yet. Explore our New Arrivals and
              Best Sellers, and enjoy free shipping above ₹999!
            </p>
            <div className="pt-2">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#FACC15] hover:bg-[#F5B818] text-[#160F29] font-extrabold text-sm shadow transition"
              >
                <span>Browse All Shoes</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          /* Active Cart & Checkout Form */
          <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Left Column: Cart Items + Address + Payment */}
            <div className="lg:col-span-8 space-y-6">
              {stockErrors.length > 0 && (
                <div className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-start gap-3 text-red-800">
                  <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  <div className="space-y-1 text-xs sm:text-sm">
                    <p className="font-extrabold">Real-Time Stock Alert</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {stockErrors.map((errMsg, idx) => (
                        <li key={idx}>{errMsg}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Your Shopping Cart */}
              <div className="bg-white rounded-3xl border border-purple-100 shadow-card p-6 space-y-4">
                <h2 className="font-display font-extrabold text-xl text-[#160F29]">
                  Your Shopping Cart ({itemCount} {itemCount === 1 ? 'Item' : 'Items'})
                </h2>

                <div className="divide-y divide-purple-100">
                  {items.map((entry) => {
                    const p = entry.product;
                    const lineTotal = Number(p.price || 0) * entry.quantity;
                    const sizeRow = (p.size_stocks || []).find((s) => s.size === entry.size);
                    const availQty = sizeRow ? Number(sizeRow.quantity) : null;
                    return (
                      <div
                        key={`${p.id}-${entry.size}`}
                        className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <img
                            src={resolveMediaUrl(p.image_url)}
                            alt={p.name}
                            className="w-20 h-16 rounded-xl bg-[#F6F5FA] object-contain p-1.5 border border-purple-100 shrink-0"
                          />
                          <div className="min-w-0">
                            <h3 className="font-display font-bold text-sm sm:text-base text-[#160F29] truncate">
                              {p.name}
                            </h3>
                            <p className="text-xs text-gray-500 mt-0.5">
                              Size: <strong className="text-[#160F29]">{entry.size}</strong>
                              {p.color_name ? ` | Color: ${p.color_name}` : ''}
                              {availQty !== null && (
                                <span
                                  className={`ml-2 font-semibold ${
                                    availQty <= 0
                                      ? 'text-red-600'
                                      : availQty < entry.quantity
                                      ? 'text-amber-600'
                                      : 'text-emerald-600'
                                  }`}
                                >
                                  · {availQty > 0 ? `${availQty} in stock` : 'Out of stock'}
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-5">
                          <div className="inline-flex items-center border border-purple-200 rounded-full bg-[#F6F5FA] px-1.5 py-1">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(p.id, entry.size, entry.quantity - 1)
                              }
                              className="w-7 h-7 rounded-full hover:bg-white font-bold text-[#160F29]"
                              aria-label="Decrease quantity"
                            >
                              −
                            </button>
                            <span className="w-8 text-center text-sm font-bold text-[#160F29]">
                              {entry.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(p.id, entry.size, entry.quantity + 1)
                              }
                              className="w-7 h-7 rounded-full hover:bg-white font-bold text-[#160F29]"
                              aria-label="Increase quantity"
                            >
                              +
                            </button>
                          </div>

                          <span className="font-display font-extrabold text-base text-[#160F29] min-w-[78px] text-right">
                            ₹{lineTotal.toLocaleString('en-IN')}
                          </span>

                          <button
                            type="button"
                            onClick={() => removeFromCart(p.id, entry.size)}
                            className="p-2 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 transition"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-purple-100 flex items-center gap-2 text-xs font-semibold">
                  <Truck className="w-4 h-4 text-emerald-600" />
                  {subtotal >= 999 ? (
                    <span className="text-emerald-700">Eligible for FREE Shipping</span>
                  ) : (
                    <span className="text-gray-600">
                      Add ₹{(999 - subtotal).toLocaleString('en-IN')} more to unlock FREE Shipping
                    </span>
                  )}
                </div>
              </div>

              {/* Shipping & Delivery Address */}
              <div className="bg-white rounded-3xl border border-purple-100 shadow-card p-6 space-y-4">
                <div>
                  <h2 className="font-display font-extrabold text-xl text-[#160F29]">
                    Shipping & Delivery Address
                  </h2>
                  <p className="text-xs font-bold text-gray-500 mt-0.5">Delivery Address</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#160F29] mb-1">Full Name *</label>
                    <input
                      type="text"
                      value={address.full_name}
                      onChange={(e) => setAddress({ ...address, full_name: e.target.value })}
                      placeholder="Enter your full name"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#160F29] mb-1">Phone Number *</label>
                    <input
                      type="tel"
                      value={address.phone}
                      onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                      placeholder="Enter 10-digit mobile number"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#160F29] mb-1">Street Address *</label>
                    <input
                      type="text"
                      value={address.street_address}
                      onChange={(e) => setAddress({ ...address, street_address: e.target.value })}
                      placeholder="Flat/House No., Building, Street Name"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#160F29] mb-1">Area / Locality</label>
                    <input
                      type="text"
                      value={address.area}
                      onChange={(e) => setAddress({ ...address, area: e.target.value })}
                      placeholder="Area, Landmark, Colony"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#160F29] mb-1">City *</label>
                    <input
                      type="text"
                      value={address.city}
                      onChange={(e) => setAddress({ ...address, city: e.target.value })}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#160F29] mb-1">State *</label>
                    <input
                      type="text"
                      value={address.state}
                      onChange={(e) => setAddress({ ...address, state: e.target.value })}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#160F29] mb-1">Pincode *</label>
                    <input
                      type="text"
                      value={address.pincode}
                      onChange={(e) => setAddress({ ...address, pincode: e.target.value })}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-5 pt-1 text-xs font-semibold text-[#160F29]">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="address_type"
                      value="home"
                      checked={address.address_type === 'home'}
                      onChange={(e) => setAddress({ ...address, address_type: e.target.value })}
                      className="text-[#6D28D9] focus:ring-[#6D28D9]"
                    />
                    <span>Home (9 AM – 6 PM)</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="address_type"
                      value="work"
                      checked={address.address_type === 'work'}
                      onChange={(e) => setAddress({ ...address, address_type: e.target.value })}
                      className="text-[#6D28D9] focus:ring-[#6D28D9]"
                    />
                    <span>Work (9 AM – 5 PM)</span>
                  </label>
                </div>
              </div>

              {/* Payment Method */}
              <div className="bg-white rounded-3xl border border-purple-100 shadow-card p-6 space-y-4">
                <h2 className="font-display font-extrabold text-xl text-[#160F29]">Payment Method</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {PAYMENT_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = paymentMethod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPaymentMethod(opt.id)}
                        className={`text-left p-3.5 rounded-2xl border-2 transition space-y-1.5 ${
                          active
                            ? 'border-[#6D28D9] bg-purple-50/70 shadow-sm'
                            : 'border-purple-100 bg-white hover:border-purple-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                              active ? 'border-[#6D28D9]' : 'border-gray-300'
                            }`}
                          >
                            {active && <span className="w-2 h-2 rounded-full bg-[#6D28D9]" />}
                          </span>
                          <Icon
                            className={`w-4 h-4 ${active ? 'text-[#6D28D9]' : 'text-gray-400'}`}
                          />
                        </div>
                        <p className="font-bold text-xs text-[#160F29] leading-snug">{opt.label}</p>
                        <p className="text-[10px] text-gray-500">{opt.sub}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Interactive Payment Details Panel */}
                <div className="rounded-2xl bg-[#F6F5FA] border border-purple-100 p-4 space-y-3">
                  {paymentMethod === 'upi' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-bold text-[#160F29]" htmlFor="upi-id">
                          Enter UPI ID (GPay / PhonePe / Paytm)
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowUpiQr((v) => !v)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-purple-200 text-[11px] font-bold text-[#6D28D9] hover:bg-purple-50 transition"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          <span>{showUpiQr ? 'Hide QR Preview' : 'Scan UPI QR Instead'}</span>
                        </button>
                      </div>
                      {!showUpiQr ? (
                        <input
                          id="upi-id"
                          type="text"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          placeholder="e.g., yourname@okaxis"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                        />
                      ) : (
                        <div className="flex flex-col sm:flex-row items-center gap-4 bg-white rounded-xl p-4 border border-purple-100">
                          <div className="w-24 h-24 rounded-xl bg-[#160F29] text-[#FACC15] flex flex-col items-center justify-center shrink-0">
                            <QrCode className="w-12 h-12" />
                            <span className="text-[9px] font-bold tracking-wider mt-1">NT UPI</span>
                          </div>
                          <div className="text-xs space-y-1 text-center sm:text-left">
                            <p className="font-bold text-[#160F29]">
                              Scan with GPay, PhonePe, or Paytm
                            </p>
                            <p className="text-gray-500">
                              Merchant VPA: <strong className="text-[#6D28D9]">ntfootwear@icici</strong>
                            </p>
                            <p className="text-emerald-700 font-semibold">
                              Amount: ₹{total.toLocaleString('en-IN')} · Instant Verification
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {paymentMethod === 'card' && (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-6">
                        <label className="block text-xs font-bold text-[#160F29] mb-1">
                          Card Number *
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={cardDetails.number}
                          onChange={(e) =>
                            setCardDetails({ ...cardDetails, number: formatCardNumber(e.target.value) })
                          }
                          placeholder="4532 •••• •••• 8910"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 bg-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-xs font-bold text-[#160F29] mb-1">
                          Expiry (MM/YY) *
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={cardDetails.expiry}
                          onChange={(e) =>
                            setCardDetails({ ...cardDetails, expiry: formatExpiry(e.target.value) })
                          }
                          placeholder="08/29"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 bg-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-xs font-bold text-[#160F29] mb-1">CVV *</label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          value={cardDetails.cvv}
                          onChange={(e) =>
                            setCardDetails({
                              ...cardDetails,
                              cvv: e.target.value.replace(/\D/g, '').slice(0, 4),
                            })
                          }
                          placeholder="•••"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 bg-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                        />
                      </div>
                      <div className="sm:col-span-12">
                        <label className="block text-xs font-bold text-[#160F29] mb-1">
                          Name on Card *
                        </label>
                        <input
                          type="text"
                          value={cardDetails.name}
                          onChange={(e) => setCardDetails({ ...cardDetails, name: e.target.value })}
                          placeholder="Cardholder full name"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                        />
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'netbanking' && (
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-[#160F29]" htmlFor="nb-bank">
                        Select Your Bank
                      </label>
                      <select
                        id="nb-bank"
                        value={selectedBank}
                        onChange={(e) => setSelectedBank(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 bg-white text-sm font-semibold text-[#160F29] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                      >
                        {INDIAN_BANKS.map((bank) => (
                          <option key={bank} value={bank}>
                            {bank}
                          </option>
                        ))}
                      </select>
                      <p className="text-[11px] text-gray-500">
                        You will be securely redirected to your selected bank portal upon placing the order.
                      </p>
                    </div>
                  )}

                  {paymentMethod === 'cod' && (
                    <div className="flex items-start gap-2.5 text-xs text-gray-700">
                      <Banknote className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-[#160F29]">Pay Cash or UPI on Delivery</p>
                        <p className="text-gray-500 mt-0.5">
                          No extra COD convenience charge. You may pay via Cash or scan the delivery
                          partner’s UPI QR code when your NT Footwear box arrives.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Order Summary */}
            <div className="lg:col-span-4 bg-white rounded-3xl border border-purple-100 shadow-card p-6 space-y-5 lg:sticky lg:top-24">
              <h2 className="font-display font-extrabold text-xl text-[#160F29]">Order Summary</h2>

              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between text-gray-600">
                  <span>Cart Subtotal ({itemCount} items)</span>
                  <span className="font-bold text-[#160F29]">
                    ₹{subtotal.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="flex items-center justify-between text-gray-600">
                  <span>Shipping Fee</span>
                  <span className="font-bold">
                    {shippingFee === 0 ? (
                      <>
                        <span className="line-through text-gray-400 mr-1.5">₹99</span>
                        <span className="text-emerald-600">FREE</span>
                      </>
                    ) : (
                      `₹${shippingFee}`
                    )}
                  </span>
                </div>

                {discountAmount > 0 && (
                  <div className="flex items-center justify-between text-emerald-700">
                    <div>
                      <span>Coupon Discount</span>
                      <p className="text-[11px] text-gray-500">
                        Code: “{appliedCoupon?.code}” applied
                      </p>
                    </div>
                    <span className="font-extrabold">- ₹{discountAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}

                <div className="flex items-center justify-between text-gray-600">
                  <span>Tax / GST</span>
                  <span className="font-semibold text-[#160F29]">Included</span>
                </div>

                <div className="border-t border-purple-100 pt-3 flex items-baseline justify-between">
                  <span className="font-display font-extrabold text-base text-[#160F29]">
                    Total Payable
                  </span>
                  <div className="text-right">
                    <p className="font-display font-black text-2xl text-[#160F29]">
                      ₹{total.toLocaleString('en-IN')}
                    </p>
                    {discountAmount > 0 && (
                      <p className="text-[11px] font-semibold text-emerald-600">
                        You Save ₹{discountAmount.toLocaleString('en-IN')} on this order
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Coupon Code Box */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#160F29] flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-[#6D28D9]" /> Coupon Code
                  </span>
                  <span className="text-[11px] text-[#6D28D9] font-semibold">Try NTFIRST500</span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter coupon code"
                    className="flex-1 px-3.5 py-2 rounded-xl border border-purple-200 text-xs font-bold uppercase focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  />
                  {appliedCoupon ? (
                    <button
                      type="button"
                      onClick={() => {
                        removeCoupon();
                        showToast('Coupon removed.', 'info');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-extrabold inline-flex items-center gap-1"
                    >
                      <span>Applied ✓</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={validatingCoupon}
                      onClick={handleApplyCoupon}
                      className="px-4 py-2 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-bold transition disabled:opacity-60"
                    >
                      {validatingCoupon ? '...' : 'Apply'}
                    </button>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={placingOrder}
                className="w-full py-3.5 px-6 rounded-full bg-[#FACC15] hover:bg-[#F5B818] text-[#160F29] font-extrabold text-sm shadow-md transition inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <span>
                  {placingOrder
                    ? 'Placing Order...'
                    : `Place Order & Pay ₹${total.toLocaleString('en-IN')}`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-gray-500 pt-1">
                <span className="inline-flex items-center gap-1">
                  <Lock className="w-3 h-3 text-[#6D28D9]" /> 256-Bit SSL Secure
                </span>
                <span className="inline-flex items-center gap-1">
                  <Truck className="w-3 h-3 text-[#6D28D9]" /> Fast Delivery
                </span>
                <span className="inline-flex items-center gap-1">
                  <RotateCcw className="w-3 h-3 text-[#6D28D9]" /> 7-Day Easy Returns
                </span>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default CartCheckoutPage;
