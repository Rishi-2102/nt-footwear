import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Users } from 'lucide-react';
import { adminApi } from '../api/client';
import { formatINR } from './adminUtils';

export default function CustomersView({ searchQuery = '', onNotify }) {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listCustomers();
      setCustomers(Array.isArray(res) ? res : []);
    } catch (err) {
      onNotify?.(err.message || 'Failed to load customers', 'error');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const q = searchQuery.trim().toLowerCase();
  const filtered = q
    ? customers.filter(
        (c) =>
          (c.full_name || '').toLowerCase().includes(q) ||
          (c.email || '').toLowerCase().includes(q) ||
          (c.phone || '').toLowerCase().includes(q)
      )
    : customers;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-display text-slate-900">Customers Directory</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Registered shoppers, order frequency, and lifetime spend across NT Footwear.
          </p>
        </div>
        <button
          type="button"
          onClick={loadCustomers}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh List
        </button>
      </div>

      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#6D28D9]" />
            <h2 className="text-base font-bold font-display text-slate-900">
              Registered Customers ({filtered.length})
            </h2>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 pl-6 pr-3">Customer</th>
                <th className="py-3.5 px-3">Email</th>
                <th className="py-3.5 px-3">Phone</th>
                <th className="py-3.5 px-3 text-center">Orders</th>
                <th className="py-3.5 px-3">Total Spent</th>
                <th className="py-3.5 pl-3 pr-6 text-right">Last Order</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Loading customer directory...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    No customers match your search.
                  </td>
                </tr>
              ) : (
                filtered.map((cust) => (
                  <tr key={cust.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 pl-6 pr-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-purple-100 text-[#6D28D9] font-bold text-xs flex items-center justify-center shrink-0">
                          {(cust.full_name || 'U').slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{cust.full_name}</div>
                          <div className="text-[11px] text-slate-400">
                            Joined {new Date(cust.date_joined).toLocaleDateString('en-IN')}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-slate-700">{cust.email}</td>
                    <td className="py-3.5 px-3 font-mono text-slate-600">{cust.phone || '—'}</td>
                    <td className="py-3.5 px-3 text-center">
                      <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-[#6D28D9] text-xs font-bold">
                        {cust.orders_count}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 font-bold text-slate-900">{formatINR(cust.total_spent)}</td>
                    <td className="py-3.5 pl-3 pr-6 text-right text-xs text-slate-500">
                      {cust.last_order_date
                        ? new Date(cust.last_order_date).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                        : 'No orders yet'}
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
