import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  IndianRupee,
  Pencil,
  Plus,
  PlusCircle,
  ShoppingBag,
  Tag,
  Trash2,
} from 'lucide-react';
import { adminApi, resolveMediaUrl } from '../api/client';
import { useRealtime } from '../context/RealtimeContext';
import AddShoeCard from './AddShoeCard';
import { DeleteConfirmModal, EditShoeModal, QuickRestockModal } from './InventoryModals';
import { formatCategoryDisplay, formatINR, getStockBadgeClasses } from './adminUtils';

export default function InventoryView({
  stats,
  refreshStats,
  searchQuery = '',
  addCardRef,
  onNotify,
  hideAddCard = false,
}) {
  const [products, setProducts] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [stockFilter, setStockFilter] = useState('all');
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [restockTarget, setRestockTarget] = useState(null);
  const [globalRestockOpen, setGlobalRestockOpen] = useState(false);

  const { subscribe } = useRealtime();
  const rtTimerRef = useRef(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listProducts({
        page,
        page_size: pageSize,
        search: searchQuery.trim() || undefined,
        stock_status: stockFilter !== 'all' ? stockFilter : undefined,
      });
      setProducts(res.results || []);
      setTotalCount(res.count ?? (res.results?.length || 0));
    } catch (err) {
      onNotify?.(err.message || 'Failed to load inventory products', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, searchQuery, stockFilter, onNotify]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, stockFilter]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    const unsub = subscribe(['product.changed', 'stock.updated', 'order.created'], () => {
      clearTimeout(rtTimerRef.current);
      rtTimerRef.current = setTimeout(() => {
        fetchProducts();
      }, 250);
    });
    return () => {
      unsub();
      clearTimeout(rtTimerRef.current);
    };
  }, [subscribe, fetchProducts]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await adminApi.exportProductsCsv();
      onNotify?.('Inventory CSV downloaded', 'success');
    } catch (err) {
      onNotify?.(err.message || 'CSV export failed', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleRefreshAll = () => {
    fetchProducts();
    refreshStats?.();
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const startItem = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(totalCount, page * pageSize);

  const lowStockTotal = (stats?.low_stock_count ?? 0) + (stats?.out_of_stock_count ?? 0);
  const criticalCount = stats?.critical_stock_count ?? 0;

  const filterLabels = {
    all: 'All Statuses',
    in_stock: 'In Stock',
    low_stock: 'Low Stock',
    out_of_stock: 'Out of Stock',
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-display text-slate-900 tracking-tight">
            {hideAddCard ? 'Products & Footwear Catalog' : 'Inventory & Stock Management'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Monitor shoe stock levels, add new products, and update size inventory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 shadow-sm transition"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setFilterMenuOpen((o) => !o)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold shadow-sm transition ${
                stockFilter !== 'all'
                  ? 'bg-purple-50 border-[#6D28D9] text-[#6D28D9]'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <Filter className="w-4 h-4" />
              <span>{stockFilter === 'all' ? 'Filter Status' : filterLabels[stockFilter]}</span>
            </button>

            {filterMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-44 rounded-xl bg-white border border-slate-200 shadow-lg py-1 z-30">
                {Object.entries(filterLabels).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setStockFilter(key);
                      setFilterMenuOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 ${
                      stockFilter === key ? 'text-[#6D28D9] bg-purple-50/70' : 'text-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setGlobalRestockOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs sm:text-sm font-semibold text-slate-800 shadow-sm transition"
          >
            <Plus className="w-4 h-4 text-[#6D28D9]" />
            <span>Quick Restock</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Shoes / SKUs</span>
            <div className="w-9 h-9 rounded-full bg-purple-100 text-[#6D28D9] flex items-center justify-center">
              <Tag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold font-display text-slate-900">
            {stats?.total_skus ?? totalCount}
          </div>
          <p className="mt-2 text-xs font-semibold text-emerald-600">Active catalog SKUs live</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Low Stock Alerts</span>
            <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold font-display text-slate-900">
            {lowStockTotal} Items
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-xs text-slate-500">Action required soon</span>
            <span className="px-2 py-0.5 rounded-md bg-red-100 text-red-700 text-[11px] font-bold">
              {criticalCount} Critical
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Orders (Month)</span>
            <div className="w-9 h-9 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold font-display text-slate-900">
            {new Intl.NumberFormat('en-IN').format(stats?.monthly_orders ?? 0)}
          </div>
          <p className="mt-2 text-xs text-slate-500 font-medium">
            {stats?.fulfillment_rate ?? 100}% fulfillment
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Monthly Revenue</span>
            <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold font-display text-slate-900">
            {formatINR(stats?.monthly_revenue ?? 0)}
          </div>
          <p className="mt-2 text-xs font-semibold text-emerald-600">
            {Number(stats?.revenue_growth ?? 0) >= 0 ? '+' : ''}
            {stats?.revenue_growth ?? 0}% vs last month
          </p>
        </div>
      </div>

      {/* Add / Upload New Shoe Card */}
      {!hideAddCard && (
        <AddShoeCard cardRef={addCardRef} onCreated={handleRefreshAll} onNotify={onNotify} />
      )}

      {/* Current Inventory & Size Stock Breakdown Table */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold font-display text-slate-900">
            Current Inventory &amp; Size Stock Breakdown
          </h2>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            {stockFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setStockFilter('all')}
                className="px-2.5 py-1 rounded-full bg-purple-50 text-[#6D28D9] font-semibold hover:bg-purple-100"
              >
                {filterLabels[stockFilter]} ×
              </button>
            )}
            <span>{totalCount} SKUs total</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 pl-6 pr-3">Product Image</th>
                <th className="py-3.5 px-3">Shoe Name</th>
                <th className="py-3.5 px-3">Category</th>
                <th className="py-3.5 px-3 text-center">Color</th>
                <th className="py-3.5 px-3">Size Stock Breakdown (UK 6 - 11)</th>
                <th className="py-3.5 px-3 text-center">Total Qty</th>
                <th className="py-3.5 px-3">Status</th>
                <th className="py-3.5 pl-3 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 text-sm">
                    Loading live shoe inventory...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500 text-sm">
                    No shoes match your current search or stock filter.
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 pl-6 pr-3">
                      <div className="w-16 h-12 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center overflow-hidden p-1">
                        <img
                          src={resolveMediaUrl(product.image_url)}
                          alt={product.name}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-3 min-w-[180px]">
                      <div className="font-bold text-slate-900 leading-snug">{product.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                        <span className="font-mono">SKU: {product.sku}</span>
                        <span className="text-slate-300">•</span>
                        <span className="font-semibold text-slate-700">{formatINR(product.price)}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-xs font-medium text-slate-600 whitespace-nowrap">
                      {formatCategoryDisplay(product)}
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span
                        title={product.color_name}
                        className="inline-block w-5 h-5 rounded-full border border-slate-300 shadow-sm align-middle"
                        style={{ backgroundColor: product.color_hex || '#111827' }}
                      />
                    </td>
                    <td className="py-3.5 px-3 max-w-[270px]">
                      <div className="flex flex-wrap gap-1.5">
                        {(product.size_stocks || []).map((st) => {
                          const compactSize = st.size.replace(/\s+/g, '');
                          const isZero = st.quantity === 0;
                          const isLow = st.quantity > 0 && st.quantity <= 3;
                          return (
                            <span
                              key={st.id || st.size}
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                                isZero
                                  ? 'bg-red-50 text-red-600 border-red-200'
                                  : isLow
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-slate-50 text-slate-700 border-slate-200'
                              }`}
                            >
                              {compactSize} ({st.quantity})
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-center font-extrabold text-slate-900">
                      {product.total_stock}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${getStockBadgeClasses(
                          product.stock_status
                        )}`}
                      >
                        {product.stock_status === 'Low Stock' && <AlertTriangle className="w-3 h-3" />}
                        {product.stock_status}
                      </span>
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditTarget(product)}
                          title="Edit Shoe"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#6D28D9] hover:bg-purple-50 transition"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          title="Delete Shoe"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setRestockTarget(product)}
                          title="Quick Restock"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition"
                        >
                          <PlusCircle className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            Showing {startItem}–{endItem} of {totalCount} items
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-40 inline-flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
              .map((p, idx, arr) => (
                <React.Fragment key={p}>
                  {idx > 0 && arr[idx - 1] !== p - 1 && <span className="px-1">…</span>}
                  <button
                    type="button"
                    onClick={() => setPage(p)}
                    className={`w-8 h-8 rounded-lg text-xs font-bold transition ${
                      page === p
                        ? 'bg-purple-50 border border-[#6D28D9] text-[#6D28D9]'
                        : 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    {p}
                  </button>
                </React.Fragment>
              ))}
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-40 inline-flex items-center gap-1"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Modals */}
      {editTarget && (
        <EditShoeModal
          product={editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={handleRefreshAll}
          onNotify={onNotify}
        />
      )}
      {deleteTarget && (
        <DeleteConfirmModal
          product={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={handleRefreshAll}
          onNotify={onNotify}
        />
      )}
      {(restockTarget || globalRestockOpen) && (
        <QuickRestockModal
          product={restockTarget}
          products={products}
          onClose={() => {
            setRestockTarget(null);
            setGlobalRestockOpen(false);
          }}
          onRestocked={handleRefreshAll}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
