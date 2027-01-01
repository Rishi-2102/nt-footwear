import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { adminApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
import { formatINR } from './adminUtils';
import AddShoeCard from './AddShoeCard';
import AdminLayout from './AdminLayout';
import AdminLoginGate from './AdminLoginGate';
import CouponsView from './CouponsView';
import CustomersView from './CustomersView';
import DashboardAnalyticsView from './DashboardAnalyticsView';
import InventoryView from './InventoryView';
import OrdersView from './OrdersView';
import SettingsView from './SettingsView';

function AddShoePage({ onCreated, onNotify }) {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold font-display text-slate-900">Add New Shoe</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Create a new footwear SKU with product photography and UK size stock levels.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/admin/inventory')}
          className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
        >
          ← Back to Inventory
        </button>
      </div>
      <AddShoeCard
        onCreated={(prod) => {
          onCreated?.(prod);
          navigate('/admin/inventory');
        }}
        onNotify={onNotify}
      />
    </div>
  );
}

export function AdminRoutes() {
  const { loading: authLoading, isAuthenticated, isAdmin } = useAuth();
  const { subscribe } = useRealtime();
  const [stats, setStats] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);
  const addCardRef = useRef(null);
  const toastTimerRef = useRef(null);
  const statsRefreshTimerRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const showNotify = useCallback((message, type = 'success') => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4000);
  }, []);

  const fetchStats = useCallback(async () => {
    if (!isAuthenticated || !isAdmin) return;
    try {
      const data = await adminApi.getStats();
      setStats(data);
    } catch {
      // keep existing stats if transient failure
    }
  }, [isAuthenticated, isAdmin]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (!isAuthenticated || !isAdmin) return undefined;
    const unsubscribe = subscribe(
      ['order.created', 'order.status_updated', 'product.changed', 'stock.updated', 'coupon.changed', 'contact.received'],
      (evt) => {
        if (evt.type === 'order.created') {
          const p = evt.payload || {};
          showNotify(
            `New order ${p.order_number || ''} from ${p.full_name || 'Customer'} (${formatINR(p.total_amount || 0)})`,
            'success'
          );
        } else if (evt.type === 'contact.received') {
          const p = evt.payload || {};
          showNotify(`New contact message from ${p.full_name || 'Customer'}`, 'success');
        }

        if (evt.type !== 'contact.received') {
          clearTimeout(statsRefreshTimerRef.current);
          statsRefreshTimerRef.current = setTimeout(() => {
            fetchStats();
          }, 250);
        }
      }
    );

    return () => {
      unsubscribe();
      clearTimeout(statsRefreshTimerRef.current);
    };
  }, [isAuthenticated, isAdmin, subscribe, fetchStats, showNotify]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      clearTimeout(statsRefreshTimerRef.current);
    };
  }, []);

  const handleAddNewShoeClick = () => {
    const onInventory =
      location.pathname === '/admin' ||
      location.pathname === '/admin/' ||
      location.pathname === '/admin/inventory';
    if (onInventory && addCardRef.current) {
      addCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      navigate('/admin/add-shoe');
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#11101D] flex items-center justify-center text-white">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-[#FACC15] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-300">Loading NT Footwear Admin Portal...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !isAdmin) {
    return <AdminLoginGate />;
  }

  return (
    <AdminLayout
      stats={stats}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      onAddNewShoeClick={handleAddNewShoeClick}
      toast={toast}
      onDismissToast={() => setToast(null)}
    >
      <Routes>
        <Route
          index
          element={
            <InventoryView
              stats={stats}
              refreshStats={fetchStats}
              searchQuery={searchQuery}
              addCardRef={addCardRef}
              onNotify={showNotify}
            />
          }
        />
        <Route
          path="inventory"
          element={
            <InventoryView
              stats={stats}
              refreshStats={fetchStats}
              searchQuery={searchQuery}
              addCardRef={addCardRef}
              onNotify={showNotify}
            />
          }
        />
        <Route
          path="products"
          element={
            <InventoryView
              stats={stats}
              refreshStats={fetchStats}
              searchQuery={searchQuery}
              addCardRef={addCardRef}
              onNotify={showNotify}
              hideAddCard
            />
          }
        />
        <Route
          path="add-shoe"
          element={<AddShoePage onCreated={fetchStats} onNotify={showNotify} />}
        />
        <Route
          path="dashboard"
          element={<DashboardAnalyticsView stats={stats} mode="dashboard" onRefresh={fetchStats} />}
        />
        <Route
          path="analytics"
          element={<DashboardAnalyticsView stats={stats} mode="analytics" onRefresh={fetchStats} />}
        />
        <Route
          path="orders"
          element={<OrdersView searchQuery={searchQuery} onNotify={showNotify} refreshStats={fetchStats} />}
        />
        <Route
          path="customers"
          element={<CustomersView searchQuery={searchQuery} onNotify={showNotify} />}
        />
        <Route path="coupons" element={<CouponsView onNotify={showNotify} />} />
        <Route path="settings" element={<SettingsView />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AdminLayout>
  );
}

export default AdminRoutes;
