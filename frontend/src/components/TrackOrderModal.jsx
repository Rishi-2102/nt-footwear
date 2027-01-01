import React, { useCallback, useEffect, useState } from 'react';
import { X, Search, Package, Truck, CheckCircle2, Clock, MapPin, AlertCircle } from 'lucide-react';
import { ordersApi, resolveMediaUrl } from '../api/client';
import { useRealtime } from '../context/RealtimeContext';

const STEPS = [
  { key: 'pending', label: 'Order Placed', icon: Clock },
  { key: 'confirmed', label: 'Confirmed', icon: CheckCircle2 },
  { key: 'shipped', label: 'In Transit', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: Package },
];

export default function TrackOrderModal({ isOpen, onClose, initialOrderNumber = '' }) {
  const { connected, subscribe } = useRealtime();
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState(null);

  const fetchOrder = useCallback(async (rawCode, { silent = false } = {}) => {
    const code = (rawCode || '').trim().toUpperCase();
    if (!code) {
      if (!silent) setError('Please enter your Order Number (e.g., NT-84920).');
      return;
    }
    if (!silent) {
      setLoading(true);
      setError('');
      setOrder(null);
    }
    try {
      const data = await ordersApi.track(code);
      setOrder(data);
      setError('');
    } catch (err) {
      if (!silent) {
        setError(err.message || `No order found with number ${code}.`);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    if (initialOrderNumber) {
      setOrderNumber(initialOrderNumber);
      fetchOrder(initialOrderNumber);
    }
  }, [isOpen, initialOrderNumber, fetchOrder]);

  useEffect(() => {
    if (!isOpen || !order?.order_number) return undefined;
    const trackedNum = order.order_number.toUpperCase();
    const unsubscribe = subscribe('order.status_updated', (evt) => {
      const evtNum = (evt?.payload?.order_number || '').toUpperCase();
      if (evtNum && evtNum === trackedNum) {
        if (evt.payload.status) {
          setOrder((prev) => (prev ? { ...prev, status: evt.payload.status } : prev));
        }
        fetchOrder(trackedNum, { silent: true });
      }
    });
    return unsubscribe;
  }, [isOpen, order?.order_number, subscribe, fetchOrder]);

  if (!isOpen) return null;

  const handleTrack = async (e, overrideCode) => {
    if (e) e.preventDefault();
    await fetchOrder(overrideCode ?? orderNumber);
  };

  const activeIdx = order ? STEPS.findIndex((s) => s.key === order.status) : -1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-purple-100 overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-[#0D0A16] via-[#1B1035] to-[#0D0A16] px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <Truck className="w-5 h-5 text-[#FACC15]" />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display font-bold text-lg">Track Your Order</h3>
                {connected && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    LIVE
                  </span>
                )}
              </div>
              <p className="text-xs text-purple-200">Real-time NT Footwear dispatch & delivery status</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-gray-300 hover:text-white transition"
            aria-label="Close Track Order Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="Enter Order ID (e.g. NT-84920)"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-purple-200 focus:outline-none focus:ring-2 focus:ring-[#6D28D9] text-sm font-medium uppercase"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-semibold text-sm transition disabled:opacity-60"
            >
              {loading ? 'Tracking...' : 'Track Order'}
            </button>
          </form>

          {error && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {order && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 p-4 rounded-xl bg-[#F6F5FA] border border-purple-100">
                <div>
                  <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">
                    Order Number
                  </span>
                  <p className="font-display font-bold text-lg text-[#160F29]">{order.order_number}</p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${
                      order.status === 'cancelled'
                        ? 'bg-red-100 text-red-700'
                        : order.status === 'delivered'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-purple-100 text-[#6D28D9]'
                    }`}
                  >
                    {order.status}
                  </span>
                  <p className="text-xs text-gray-500 mt-1">
                    Total: <strong className="text-[#160F29]">₹{Number(order.total_amount).toLocaleString('en-IN')}</strong>
                  </p>
                </div>
              </div>

              {order.status !== 'cancelled' && (
                <div className="grid grid-cols-4 gap-2">
                  {STEPS.map((step, idx) => {
                    const Icon = step.icon;
                    const done = activeIdx >= idx;
                    return (
                      <div key={step.key} className="flex flex-col items-center text-center">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center mb-1.5 border-2 transition-colors ${
                            done
                              ? 'bg-[#6D28D9] border-[#6D28D9] text-white'
                              : 'bg-gray-50 border-gray-200 text-gray-400'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <span
                          className={`text-[11px] font-semibold ${
                            done ? 'text-[#160F29]' : 'text-gray-400'
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/70 text-xs text-gray-600 flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#160F29]">
                    {order.full_name} · {order.phone}
                  </p>
                  <p>
                    {order.street_address}
                    {order.area ? `, ${order.area}` : ''}, {order.city}, {order.state} - {order.pincode}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Items ({order.items?.length || 0})
                </h4>
                <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl overflow-hidden">
                  {(order.items || []).map((item) => (
                    <div key={item.id} className="flex items-center gap-3 p-3 bg-white">
                      <img
                        src={resolveMediaUrl(item.image_url)}
                        alt={item.product_name}
                        className="w-12 h-12 rounded-lg object-contain bg-[#F6F5FA] p-1"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[#160F29] truncate">{item.product_name}</p>
                        <p className="text-xs text-gray-500">
                          Size: {item.size} · Qty: {item.quantity}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-[#160F29]">
                        ₹{Number(item.line_total).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
