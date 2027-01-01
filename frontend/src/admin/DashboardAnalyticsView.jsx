import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  IndianRupee,
  Package,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { formatINR, getOrderStatusClasses } from './adminUtils';

export default function DashboardAnalyticsView({ stats, mode = 'dashboard', onRefresh }) {
  const categories = stats?.category_breakdown || [];
  const recentOrders = stats?.recent_orders || [];
  const maxRevenue = Math.max(1, ...categories.map((c) => Number(c.revenue || 0)));
  const maxStock = Math.max(1, ...categories.map((c) => Number(c.total_stock || 0)));

  const categoryColors = {
    men: 'bg-[#6D28D9]',
    women: 'bg-[#FACC15]',
    kids: 'bg-sky-500',
    unisex: 'bg-emerald-500',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold font-display text-slate-900">
            {mode === 'analytics' ? 'Revenue & Category Analytics' : 'Executive Dashboard'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Real-time storefront performance, category sales breakdown, and order fulfillment metrics.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            Refresh Metrics
          </button>
          <Link
            to="/admin/inventory"
            className="px-4 py-2 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            Manage Inventory <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Top KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Monthly Revenue</span>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold font-display text-slate-900">
            {formatINR(stats?.monthly_revenue ?? 0)}
          </div>
          <div className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
            <TrendingUp className="w-3.5 h-3.5" />
            {Number(stats?.revenue_growth ?? 0) >= 0 ? '+' : ''}
            {stats?.revenue_growth ?? 0}% vs previous 30 days
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Monthly Orders</span>
            <ShoppingBag className="w-4 h-4 text-[#6D28D9]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold font-display text-slate-900">
            {stats?.monthly_orders ?? 0}
          </div>
          <div className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            {stats?.fulfillment_rate ?? 100}% fulfillment rate
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Active Orders Queue</span>
            <Package className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold font-display text-slate-900">
            {stats?.active_orders_count ?? 0}
          </div>
          <Link to="/admin/orders" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#6D28D9] hover:underline">
            Process orders <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Low &amp; Critical Stock</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold font-display text-slate-900">
            {(stats?.low_stock_count ?? 0) + (stats?.out_of_stock_count ?? 0)} SKUs
          </div>
          <div className="mt-2 text-xs text-red-600 font-semibold">
            {stats?.critical_stock_count ?? 0} critical / out-of-stock alerts
          </div>
        </div>
      </div>

      {/* Category Revenue & Stock Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold font-display text-slate-900">Revenue by Category</h2>
              <p className="text-xs text-slate-500">Non-cancelled order line totals across footwear segments</p>
            </div>
            <BarChart3 className="w-5 h-5 text-[#6D28D9]" />
          </div>
          <div className="space-y-4">
            {categories.length === 0 ? (
              <p className="text-xs text-slate-400">No category revenue recorded yet.</p>
            ) : (
              categories.map((cat) => {
                const pct = Math.max(4, Math.round((Number(cat.revenue || 0) / maxRevenue) * 100));
                return (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-800">
                        {cat.label} <span className="text-slate-400 font-normal">({cat.product_count} SKUs)</span>
                      </span>
                      <span className="text-slate-900 font-bold">{formatINR(cat.revenue)}</span>
                    </div>
                    <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          categoryColors[cat.category] || 'bg-[#6D28D9]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold font-display text-slate-900">Inventory Distribution by Category</h2>
              <p className="text-xs text-slate-500">Available pairs across Men, Women, Kids &amp; Unisex</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-purple-50 text-[#6D28D9] text-xs font-bold">
              {stats?.total_skus ?? 0} Total SKUs
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            {categories.map((cat) => {
              const heightPct = Math.max(18, Math.round((Number(cat.total_stock || 0) / maxStock) * 100));
              return (
                <div
                  key={cat.category}
                  className="bg-slate-50 rounded-xl border border-slate-200/80 p-3 flex flex-col items-center"
                >
                  <div className="h-32 w-full flex items-end justify-center pb-2">
                    <div
                      className={`w-10 rounded-t-lg transition-all duration-500 ${
                        categoryColors[cat.category] || 'bg-[#6D28D9]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <div className="text-sm font-extrabold text-slate-900">{cat.total_stock}</div>
                  <div className="text-[11px] font-semibold text-slate-600">{cat.label}</div>
                  <div className="text-[10px] text-slate-400">{cat.product_count} styles</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Orders Feed */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold font-display text-slate-900">Recent Customer Orders</h2>
            <p className="text-xs text-slate-500">Latest checkouts synced from the storefront</p>
          </div>
          <Link to="/admin/orders" className="text-xs font-bold text-[#6D28D9] hover:underline">
            View All Orders →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider border-b border-slate-100">
                <th className="py-3 pl-6 pr-3">Order #</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Items</th>
                <th className="py-3 px-3">Payment</th>
                <th className="py-3 px-3">Total</th>
                <th className="py-3 pl-3 pr-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No orders placed yet.
                  </td>
                </tr>
              ) : (
                recentOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50/60">
                    <td className="py-3 pl-6 pr-3 font-mono font-bold text-slate-900">{ord.order_number}</td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-800">{ord.full_name}</div>
                      <div className="text-slate-400">{ord.city}, {ord.state}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      {ord.items?.length || 0} item(s)
                    </td>
                    <td className="py-3 px-3 uppercase font-semibold text-slate-600">{ord.payment_method}</td>
                    <td className="py-3 px-3 font-bold text-slate-900">{formatINR(ord.total_amount)}</td>
                    <td className="py-3 pl-3 pr-6 text-right">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full font-semibold capitalize ${getOrderStatusClasses(
                          ord.status
                        )}`}
                      >
                        {ord.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
