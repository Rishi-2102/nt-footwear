import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Plus, Tag, Trash2 } from 'lucide-react';
import { adminApi } from '../api/client';
import { useRealtime } from '../context/RealtimeContext';
import { formatINR } from './adminUtils';

const INITIAL_COUPON = {
  code: '',
  discount_type: 'flat',
  discount_value: '',
  min_order_amount: '0',
  expiry_date: '',
  is_active: true,
};

export default function CouponsView({ onNotify }) {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(INITIAL_COUPON);
  const [saving, setSaving] = useState(false);
  const { subscribe } = useRealtime();
  const rtTimerRef = useRef(null);

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listCoupons();
      setCoupons(Array.isArray(res) ? res : []);
    } catch (err) {
      onNotify?.(err.message || 'Failed to load coupons', 'error');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  useEffect(() => {
    const unsub = subscribe('coupon.changed', () => {
      clearTimeout(rtTimerRef.current);
      rtTimerRef.current = setTimeout(() => {
        loadCoupons();
      }, 250);
    });
    return () => {
      unsub();
      clearTimeout(rtTimerRef.current);
    };
  }, [subscribe, loadCoupons]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.code.trim() || !form.discount_value) return;
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        discount_type: form.discount_type,
        discount_value: Number(form.discount_value),
        min_order_amount: Number(form.min_order_amount || 0),
        is_active: form.is_active,
        expiry_date: form.expiry_date || null,
      };
      const created = await adminApi.createCoupon(payload);
      setCoupons((prev) => [...prev, created]);
      setForm(INITIAL_COUPON);
      onNotify?.(`Coupon "${created.code}" created`, 'success');
    } catch (err) {
      onNotify?.(err.message || 'Could not create coupon', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (coupon) => {
    try {
      const updated = await adminApi.updateCoupon(coupon.id, { is_active: !coupon.is_active });
      setCoupons((prev) => prev.map((c) => (c.id === coupon.id ? updated : c)));
      onNotify?.(
        `Coupon "${updated.code}" ${updated.is_active ? 'activated' : 'paused'}`,
        'success'
      );
    } catch (err) {
      onNotify?.(err.message || 'Failed to update coupon', 'error');
    }
  };

  const handleDelete = async (coupon) => {
    if (!window.confirm(`Delete coupon "${coupon.code}"?`)) return;
    try {
      await adminApi.deleteCoupon(coupon.id);
      setCoupons((prev) => prev.filter((c) => c.id !== coupon.id));
      onNotify?.(`Deleted coupon "${coupon.code}"`, 'success');
    } catch (err) {
      onNotify?.(err.message || 'Failed to delete coupon', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold font-display text-slate-900">Coupons &amp; Offers</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Create promo codes, manage flat or percentage discounts, and toggle active offers.
        </p>
      </div>

      {/* Create Coupon Card */}
      <section className="bg-white rounded-2xl border border-slate-200 border-t-4 border-t-[#6D28D9] p-6 shadow-sm">
        <h2 className="text-base font-bold font-display text-slate-900 mb-4 flex items-center gap-2">
          <Tag className="w-4 h-4 text-[#6D28D9]" />
          Create New Promo Coupon
        </h2>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Coupon Code</label>
            <input
              type="text"
              required
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
              placeholder="NTSTYLE25"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono uppercase focus:ring-2 focus:ring-[#6D28D9] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Discount Type</label>
            <select
              value={form.discount_type}
              onChange={(e) => setForm((f) => ({ ...f, discount_type: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="flat">Flat (₹ Off)</option>
              <option value="percent">Percent (% Off)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Value ({form.discount_type === 'flat' ? '₹' : '%'})
            </label>
            <input
              type="number"
              required
              min="1"
              value={form.discount_value}
              onChange={(e) => setForm((f) => ({ ...f, discount_value: e.target.value }))}
              placeholder={form.discount_type === 'flat' ? '500' : '20'}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Min Order (₹)</label>
            <input
              type="number"
              min="0"
              value={form.min_order_amount}
              onChange={(e) => setForm((f) => ({ ...f, min_order_amount: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry Date</label>
            <input
              type="date"
              value={form.expiry_date}
              onChange={(e) => setForm((f) => ({ ...f, expiry_date: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-4 rounded-xl bg-[#FACC15] hover:bg-[#eab308] text-[#11101D] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Adding...' : 'Create Coupon'}
          </button>
        </form>
      </section>

      {/* Coupons List */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 pl-6 pr-3">Code</th>
                <th className="py-3.5 px-3">Discount</th>
                <th className="py-3.5 px-3">Min Order</th>
                <th className="py-3.5 px-3">Expiry</th>
                <th className="py-3.5 px-3">Status</th>
                <th className="py-3.5 pl-3 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Loading coupons...
                  </td>
                </tr>
              ) : coupons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No coupons created yet.
                  </td>
                </tr>
              ) : (
                coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 pl-6 pr-3 font-mono font-bold text-[#6D28D9]">{c.code}</td>
                    <td className="py-3.5 px-3 font-bold text-slate-900">
                      {c.discount_type === 'flat'
                        ? `${formatINR(c.discount_value)} Flat Off`
                        : `${Number(c.discount_value)}% Off`}
                    </td>
                    <td className="py-3.5 px-3 text-slate-600">{formatINR(c.min_order_amount)}</td>
                    <td className="py-3.5 px-3 text-slate-600">{c.expiry_date || 'No expiry'}</td>
                    <td className="py-3.5 px-3">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(c)}
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                          c.is_active
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        {c.is_active ? 'Active' : 'Paused'}
                      </button>
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                        title="Delete Coupon"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
