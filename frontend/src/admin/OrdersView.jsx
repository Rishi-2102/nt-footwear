import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, Package, RefreshCw, X } from 'lucide-react';
import { adminApi, resolveMediaUrl } from '../api/client';
import { useRealtime } from '../context/RealtimeContext';
import { ORDER_STATUS_OPTIONS, formatINR, getOrderStatusClasses } from './adminUtils';

export default function OrdersView({ searchQuery = '', onNotify, refreshStats }) {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const { subscribe } = useRealtime();
  const rtTimerRef = useRef(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listOrders({
        status: statusFilter !== 'all' ? statusFilter : undefined,
        search: searchQuery.trim() || undefined,
      });
      setOrders(Array.isArray(res) ? res : res?.results || []);
    } catch (err) {
      onNotify?.(err.message || 'Failed to load orders', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery, onNotify]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const unsub = subscribe(['order.created', 'order.status_updated'], () => {
      clearTimeout(rtTimerRef.current);
      rtTimerRef.current = setTimeout(() => {
        loadOrders();
      }, 250);
    });
    return () => {
      unsub();
      clearTimeout(rtTimerRef.current);
    };
  }, [subscribe, loadOrders]);

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      const updated = await adminApi.updateOrderStatus(orderId, nextStatus);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      if (selectedOrder?.id === orderId) setSelectedOrder(updated);
      onNotify?.(`Order ${updated.order_number} marked as ${updated.status}`, 'success');
      refreshStats?.();
    } catch (err) {
      onNotify?.(err.message || 'Failed to update order status', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const tabs = [
    { key: 'all', label: 'All Orders' },
    { key: 'pending', label: 'Pending' },
    { key: 'confirmed', label: 'Confirmed' },
    { key: 'shipped', label: 'Shipped' },
    { key: 'delivered', label: 'Delivered' },
    { key: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-display text-slate-900">Orders Management</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Track live customer purchases, verify payments, and update fulfillment status.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOrders}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 shadow-sm"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Orders
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setStatusFilter(t.key)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
              statusFilter === t.key
                ? 'bg-[#6D28D9] text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Orders Table */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 pl-6 pr-3">Order #</th>
                <th className="py-3.5 px-3">Customer</th>
                <th className="py-3.5 px-3">Items Purchased</th>
                <th className="py-3.5 px-3">Payment</th>
                <th className="py-3.5 px-3">Total (₹)</th>
                <th className="py-3.5 px-3">Status</th>
                <th className="py-3.5 pl-3 pr-6 text-right">Update / View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Loading live orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No orders found matching your filter.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 pl-6 pr-3 whitespace-nowrap">
                      <div className="font-mono font-bold text-slate-900">{order.order_number}</div>
                      <div className="text-[11px] text-slate-400">
                        {new Date(order.created_at).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 min-w-[160px]">
                      <div className="font-semibold text-slate-900">{order.full_name}</div>
                      <div className="text-xs text-slate-500">
                        {order.phone} • {order.city}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 min-w-[220px]">
                      <div className="space-y-1">
                        {(order.items || []).slice(0, 2).map((item) => (
                          <div key={item.id} className="flex items-center gap-2 text-xs">
                            <img
                              src={resolveMediaUrl(item.image_url)}
                              alt={item.product_name}
                              className="w-7 h-6 object-contain rounded bg-slate-50 border border-slate-200 shrink-0"
                            />
                            <span className="truncate max-w-[180px] font-medium text-slate-800">
                              {item.product_name}
                            </span>
                            <span className="text-slate-400 shrink-0">
                              ({item.size}) ×{item.quantity}
                            </span>
                          </div>
                        ))}
                        {(order.items?.length || 0) > 2 && (
                          <span className="text-[11px] text-[#6D28D9] font-semibold">
                            +{order.items.length - 2} more item(s)
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold uppercase">
                        {order.payment_method}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 font-extrabold text-slate-900 whitespace-nowrap">
                      {formatINR(order.total_amount)}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${getOrderStatusClasses(
                          order.status
                        )}`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <select
                          aria-label={`Status for ${order.order_number}`}
                          value={order.status}
                          disabled={updatingId === order.id}
                          onChange={(e) => handleStatusChange(order.id, e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-[#6D28D9] focus:outline-none disabled:opacity-50"
                        >
                          {ORDER_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          title="Inspect Order Details"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#6D28D9] hover:bg-purple-50 transition"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-200">
            <div className="px-6 py-4 bg-[#161426] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-[#FACC15]" />
                <h3 className="font-bold font-display">Order {selectedOrder.order_number}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs sm:text-sm max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                <div>
                  <p className="text-[11px] font-bold uppercase text-slate-400">Customer &amp; Delivery</p>
                  <p className="font-bold text-slate-900 mt-1">{selectedOrder.full_name}</p>
                  <p className="text-slate-600">{selectedOrder.phone}</p>
                  <p className="text-slate-600 mt-1">
                    {selectedOrder.street_address}
                    {selectedOrder.area ? `, ${selectedOrder.area}` : ''}
                  </p>
                  <p className="text-slate-600">
                    {selectedOrder.city}, {selectedOrder.state} - {selectedOrder.pincode}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase text-slate-400">Payment Summary</p>
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span>{formatINR(selectedOrder.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Shipping</span>
                    <span>
                      {Number(selectedOrder.shipping_fee) === 0 ? 'FREE' : formatINR(selectedOrder.shipping_fee)}
                    </span>
                  </div>
                  {Number(selectedOrder.discount_amount) > 0 && (
                    <div className="flex justify-between text-emerald-600 font-semibold">
                      <span>Coupon ({selectedOrder.coupon_code})</span>
                      <span>-{formatINR(selectedOrder.discount_amount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-extrabold text-slate-900 pt-1 border-t border-slate-200">
                    <span>Total Paid ({selectedOrder.payment_method?.toUpperCase()})</span>
                    <span>{formatINR(selectedOrder.total_amount)}</span>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-700 mb-2">Line Items</p>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {(selectedOrder.items || []).map((item) => (
                    <div key={item.id} className="p-3 flex items-center justify-between gap-3 bg-white">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={resolveMediaUrl(item.image_url)}
                          alt={item.product_name}
                          className="w-11 h-9 object-contain rounded bg-slate-50 border border-slate-200 p-0.5"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate">{item.product_name}</p>
                          <p className="text-xs text-slate-500">
                            SKU: {item.product_sku} • Size: {item.size} • Qty: {item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="font-bold text-slate-900 shrink-0">{formatINR(item.line_total)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
