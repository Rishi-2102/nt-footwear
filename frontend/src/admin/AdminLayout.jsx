import React, { useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  ChevronDown,
  ExternalLink,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  PlusCircle,
  Radio,
  Search,
  Settings,
  ShoppingBag,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
import { formatINR } from './adminUtils';

export default function AdminLayout({
  children,
  stats,
  searchQuery,
  onSearchChange,
  onAddNewShoeClick,
  toast,
  onDismissToast,
}) {
  const { user, logout } = useAuth();
  const { connected, status: sseStatus, events } = useRealtime();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [ownerMenuOpen, setOwnerMenuOpen] = useState(false);
  const [seenEventCount, setSeenEventCount] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();

  const liveNotifications = useMemo(() => {
    return (events || [])
      .filter((ev) => {
        if (!ev?.type || ev.type === 'connected') return false;
        if (ev.type === 'order.created' || ev.type === 'contact.received') return true;
        if (ev.type === 'stock.updated') {
          const st = ev.payload?.stock_status;
          const total = Number(ev.payload?.total_stock ?? 99);
          return st === 'Low Stock' || st === 'Out of Stock' || total <= 15;
        }
        return false;
      })
      .slice(0, 8);
  }, [events]);

  const unreadLiveCount = Math.max(0, liveNotifications.length - seenEventCount);

  const lowStockBadge = (stats?.low_stock_count ?? 0) + (stats?.out_of_stock_count ?? 0);
  const activeOrdersBadge = stats?.active_orders_count ?? 0;
  const ownerName = user?.full_name || 'Naveen Kumar';
  const initials = ownerName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const navItems = [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Products / Shoes', to: '/admin/products', icon: ShoppingBag },
    { label: 'Add Shoe', to: '/admin/add-shoe', icon: PlusCircle },
    {
      label: 'Inventory & Stock',
      to: '/admin/inventory',
      matchPaths: ['/admin', '/admin/', '/admin/inventory'],
      icon: Layers,
      badge: lowStockBadge,
    },
    {
      label: 'Orders',
      to: '/admin/orders',
      icon: Package,
      badge: activeOrdersBadge,
    },
    { label: 'Customers', to: '/admin/customers', icon: Users },
    { label: 'Coupons & Offers', to: '/admin/coupons', icon: Tag },
    { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
    { label: 'Settings', to: '/admin/settings', icon: Settings },
  ];

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      const p = location.pathname;
      if (!p.includes('/orders') && !p.includes('/customers') && !p.includes('/inventory') && p !== '/admin') {
        navigate('/admin/inventory');
      }
    }
  };

  const renderSidebarContent = (isMobile = false) => {
    const isNarrow = collapsed && !isMobile;
    return (
      <div className="flex flex-col h-full bg-[#11101D] text-slate-300 select-none">
        {/* Brand Header */}
        <div
          className={`h-16 px-4 flex items-center border-b border-white/10 shrink-0 ${
            isNarrow ? 'justify-center' : 'gap-2.5'
          }`}
        >
          <Link to="/admin" className="flex items-center gap-2.5 min-w-0">
            <svg
              width="36"
              height="28"
              viewBox="0 0 64 46"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="shrink-0"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="ntAdminGrad" x1="0" y1="0" x2="64" y2="46" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FACC15" />
                  <stop offset="55%" stopColor="#F5B818" />
                  <stop offset="100%" stopColor="#7C3AED" />
                </linearGradient>
              </defs>
              <path
                d="M5 38L13 8H20.5L26.5 24.5L31.5 8H49L46.5 14.5H39.5L33.5 38H26.5L20 20.5L15 38H5Z"
                fill="url(#ntAdminGrad)"
              />
              <path
                d="M36 27C43.5 27 52.5 23 59 15.5C57 25 49 34 36.5 36.5C33.5 37 31 35.5 32 32.5C32.7 30.3 34 27 36 27Z"
                fill="#FFFFFF"
              />
              <path
                d="M38 38.5C47 37.5 55.5 33 61 25C58 34.5 49.5 41 37 41.5L38 38.5Z"
                fill="#FACC15"
              />
            </svg>
            {!isNarrow && (
              <div className="min-w-0">
                <div className="text-white font-display font-extrabold text-[13px] tracking-wide truncate leading-tight">
                  NT FOOTWEAR ADMIN
                </div>
                <span className="inline-block mt-0.5 px-1.5 py-[1px] rounded bg-[#FACC15] text-[#11101D] text-[9px] font-extrabold tracking-wider uppercase">
                  MANAGEMENT PORTAL
                </span>
              </div>
            )}
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="ml-auto text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const customActive = item.matchPaths
              ? item.matchPaths.includes(location.pathname)
              : false;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                title={isNarrow ? item.label : undefined}
                className={({ isActive }) => {
                  const active = customActive || isActive;
                  return `group flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-medium transition ${
                    active
                      ? 'bg-[#241F3D] text-white font-semibold shadow-sm border border-[#6D28D9]/40'
                      : 'text-slate-300/85 hover:bg-white/5 hover:text-white'
                  }`;
                }}
              >
                {({ isActive }) => {
                  const active = customActive || isActive;
                  return (
                    <>
                      <div className={`flex items-center gap-3 min-w-0 ${isNarrow ? 'mx-auto' : ''}`}>
                        <Icon
                          className={`w-[17px] h-[17px] shrink-0 ${
                            active ? 'text-[#FACC15]' : 'text-slate-400 group-hover:text-slate-200'
                          }`}
                        />
                        {!isNarrow && <span className="truncate">{item.label}</span>}
                      </div>
                      {!isNarrow && typeof item.badge === 'number' && item.badge > 0 && (
                        <span className="ml-2 px-2 py-0.5 rounded-full bg-[#6D28D9] text-white text-[11px] font-bold leading-none">
                          {item.badge}
                        </span>
                      )}
                    </>
                  );
                }}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Status & Collapse */}
        <div className="p-3.5 border-t border-white/10 space-y-2.5 shrink-0">
          <div className={`flex items-center justify-between gap-2 text-xs ${isNarrow ? 'justify-center' : 'px-1'}`}>
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  connected
                    ? 'bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse'
                    : 'bg-amber-400 animate-pulse'
                }`}
              />
              {!isNarrow && (
                <span className="text-slate-400 truncate">
                  System: <span className="text-emerald-400 font-semibold">Online</span>
                </span>
              )}
            </div>
            {!isNarrow && (
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-extrabold tracking-wider uppercase shrink-0 ${
                  connected
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                    : 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                }`}
              >
                <Radio className="w-2.5 h-2.5" />
                {connected ? 'LIVE SYNC' : sseStatus === 'connecting' ? 'Connecting' : 'Reconnecting...'}
              </span>
            )}
          </div>
          {!isMobile && (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-white/5 transition ${
                isNarrow ? 'justify-center' : ''
              }`}
            >
              {isNarrow ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <>
                  <PanelLeftClose className="w-4 h-4" />
                  <span>Quick collapse</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-[#F6F5FA] text-slate-900">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[74px]' : 'w-[244px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderSidebarContent(false)}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="w-64 h-full">{renderSidebarContent(true)}</div>
          <div className="flex-1 bg-black/60" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Top Dark Header Bar (#161426) */}
        <header className="sticky top-0 z-30 h-16 bg-[#161426] border-b border-white/10 px-4 lg:px-6 flex items-center justify-between gap-3 text-white">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-lg text-slate-300 hover:bg-white/10"
              aria-label="Open admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search products, SKU, orders..."
                className="w-full pl-10 pr-8 py-2 rounded-xl bg-[#221F35] border border-white/10 text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
            <button
              type="button"
              onClick={onAddNewShoeClick}
              className="px-3.5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#eab308] text-[#11101D] font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-sm transition"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span className="hidden sm:inline">Add New Shoe</span>
              <span className="sm:hidden">Add</span>
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => {
                    const next = !o;
                    if (next) setSeenEventCount(liveNotifications.length);
                    return next;
                  });
                  setOwnerMenuOpen(false);
                }}
                className="relative p-2 rounded-xl bg-[#221F35] hover:bg-white/10 border border-white/10 text-slate-200 transition"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {(unreadLiveCount > 0 || lowStockBadge > 0 || activeOrdersBadge > 0) && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-[#161426]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white text-slate-800 shadow-xl border border-slate-200 p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Live Alerts</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                          connected ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {connected ? 'LIVE' : 'RETRYING'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="space-y-2 text-xs max-h-72 overflow-y-auto">
                    {liveNotifications.map((ev, idx) => {
                      if (ev.type === 'order.created') {
                        return (
                          <button
                            key={ev.id || `ord-${idx}`}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              navigate('/admin/orders');
                            }}
                            className="w-full text-left p-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200/80 flex items-start gap-2.5"
                          >
                            <ShoppingBag className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            <div>
                              <p className="font-bold text-slate-900">
                                New Order {ev.payload?.order_number}
                              </p>
                              <p className="text-slate-600 mt-0.5">
                                {ev.payload?.full_name} • {formatINR(ev.payload?.total_amount)}
                              </p>
                            </div>
                          </button>
                        );
                      }
                      if (ev.type === 'contact.received') {
                        return (
                          <div
                            key={ev.id || `cnt-${idx}`}
                            className="w-full text-left p-2.5 rounded-xl bg-sky-50 border border-sky-200/80 flex items-start gap-2.5"
                          >
                            <Mail className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                            <div>
                              <p className="font-bold text-slate-900">
                                Contact from {ev.payload?.full_name}
                              </p>
                              <p className="text-slate-600 mt-0.5 truncate max-w-[210px]">
                                {ev.payload?.subject || 'Customer inquiry'}
                              </p>
                            </div>
                          </div>
                        );
                      }
                      return (
                        <button
                          key={ev.id || `stk-${idx}`}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            navigate('/admin/inventory');
                          }}
                          className="w-full text-left p-2.5 rounded-xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200/80 flex items-start gap-2.5"
                        >
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold text-slate-900">
                              {ev.payload?.stock_status}: {ev.payload?.name}
                            </p>
                            <p className="text-slate-600 mt-0.5">
                              SKU {ev.payload?.sku} • {ev.payload?.total_stock} pairs remaining
                            </p>
                          </div>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/admin/inventory');
                      }}
                      className="w-full text-left p-2.5 rounded-xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200/80 flex items-start gap-2.5"
                    >
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-slate-900">{lowStockBadge} Low / Out of Stock SKUs</p>
                        <p className="text-slate-600 mt-0.5">
                          {stats?.critical_stock_count ?? 0} critical items need restocking.
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/admin/orders');
                      }}
                      className="w-full text-left p-2.5 rounded-xl bg-purple-50 hover:bg-purple-100/80 border border-purple-200/80 flex items-start gap-2.5"
                    >
                      <Package className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-slate-900">{activeOrdersBadge} Active Orders</p>
                        <p className="text-slate-600 mt-0.5">Pending, confirmed &amp; in-transit shipments.</p>
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Owner Profile */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setOwnerMenuOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 pl-2 pr-2.5 py-1 rounded-xl hover:bg-white/10 transition"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6D28D9] to-[#FACC15] p-[1.5px] shrink-0">
                  <div className="w-full h-full rounded-full bg-[#1E1B33] flex items-center justify-center text-xs font-extrabold text-[#FACC15]">
                    {initials || 'NK'}
                  </div>
                </div>
                <div className="hidden lg:block text-left leading-tight">
                  <span className="block text-[10px] text-slate-400">Owner:</span>
                  <span className="block text-xs font-bold text-white">{ownerName}</span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden lg:block" />
              </button>

              {ownerMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-xl bg-white text-slate-800 shadow-xl border border-slate-200 py-1.5 z-50 text-xs">
                  <div className="px-3.5 py-2 border-b border-slate-100">
                    <p className="font-bold text-slate-900">{ownerName}</p>
                    <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                  </div>
                  <Link
                    to="/"
                    onClick={() => setOwnerMenuOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 hover:bg-slate-50 text-slate-700 font-medium"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    View Storefront
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setOwnerMenuOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-red-50 text-red-600 font-semibold text-left"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>

            {/* Logout Button */}
            <button
              type="button"
              onClick={logout}
              title="Logout"
              className="p-2 rounded-xl bg-[#221F35] hover:bg-red-500/20 hover:text-red-300 border border-white/10 text-slate-300 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Toast Banner */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 max-w-sm">
            <div
              className={`px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold flex items-center gap-3 ${
                toast.type === 'error'
                  ? 'bg-red-950 text-red-100 border-red-700'
                  : 'bg-[#161426] text-white border-[#6D28D9]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  toast.type === 'error' ? 'bg-red-400' : 'bg-[#FACC15]'
                }`}
              />
              <span className="flex-1">{toast.message}</span>
              <button type="button" onClick={onDismissToast} className="text-slate-400 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto">{children}</main>

        {/* Bottom Dark/Muted Footer matching mockup */}
        <footer className="bg-[#11101D] text-slate-400 text-[11px] px-6 py-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10">
          <span>
            © 2025 NT Footwear Admin Portal • All Rights Reserved • Version 2.4.1 • Chennai &amp; Ambur HQ
          </span>
          <div className="flex items-center gap-4">
            <Link to="/admin/settings" className="hover:text-[#FACC15] transition">
              System Support
            </Link>
            <span>|</span>
            <Link to="/contact" className="hover:text-[#FACC15] transition">
              Documentation
            </Link>
            <span>|</span>
            <Link to="/" className="hover:text-[#FACC15] transition">
              Storefront
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
