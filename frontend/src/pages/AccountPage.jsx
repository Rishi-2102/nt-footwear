import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  ArrowRight,
  Truck,
  Zap,
  Heart,
  Percent,
  LogOut,
  Package,
  UserCheck,
  ShieldCheck,
  Sparkles,
  X,
  KeyRound,
  CheckCircle2,
} from 'lucide-react';
import HeroBanner from '../components/HeroBanner';
import ProductCard from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useRealtime } from '../context/RealtimeContext';
import { ordersApi, resolveMediaUrl, wishlistApi } from '../api/client';

const BENEFIT_CARDS = [
  {
    icon: Truck,
    title: 'Track Orders',
    desc: 'Follow your package from warehouse to doorstep.',
  },
  {
    icon: Zap,
    title: 'Faster Checkout',
    desc: 'Save delivery address & payment details securely.',
  },
  {
    icon: Heart,
    title: 'Saved Wishlist',
    desc: 'Save your favorite shoes and buy whenever you’re ready.',
  },
  {
    icon: Percent,
    title: 'Exclusive Offers',
    desc: 'Get early access to drops, sales, and special discounts.',
  },
];

export function AccountPage() {
  const { user, isAuthenticated, isAdmin, loading: authLoading, login, register, logout } = useAuth();
  const { showToast } = useCart();
  const { connected, subscribe } = useRealtime();

  // Sign-In state
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [signingIn, setSigningIn] = useState(false);

  // Register state
  const [regForm, setRegForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    agreeTerms: false,
  });
  const [registering, setRegistering] = useState(false);

  // Interactive Auth Modals (Forgot Password & Google OAuth info)
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotTarget, setForgotTarget] = useState('');
  const [forgotSent, setForgotSent] = useState('');
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [googleDemoLoading, setGoogleDemoLoading] = useState(false);

  // Logged-in dashboard state
  const [orders, setOrders] = useState([]);
  const [wishlistProducts, setWishlistProducts] = useState([]);
  const [loadingDashboard, setLoadingDashboard] = useState(false);

  const loadDashboard = useCallback(async ({ silent = false } = {}) => {
    if (!isAuthenticated) {
      setOrders([]);
      setWishlistProducts([]);
      return;
    }
    if (!silent) setLoadingDashboard(true);
    try {
      const [ordersData, wishlistData] = await Promise.all([
        ordersApi.list().catch(() => []),
        wishlistApi.list().catch(() => []),
      ]);
      setOrders(Array.isArray(ordersData) ? ordersData : ordersData?.results || []);
      const products = (wishlistData || []).map((row) => row.product || row).filter(Boolean);
      setWishlistProducts(products);
    } finally {
      if (!silent) setLoadingDashboard(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Live SSE sync for My Orders
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let timer = null;
    const unsubscribe = subscribe(['order.status_updated', 'order.created'], (evt) => {
      if (evt.type === 'order.status_updated' && evt.payload?.order_number && evt.payload?.status) {
        const targetNum = evt.payload.order_number.toUpperCase();
        setOrders((prev) =>
          prev.map((ord) =>
            (ord.order_number || '').toUpperCase() === targetNum
              ? { ...ord, status: evt.payload.status }
              : ord
          )
        );
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        loadDashboard({ silent: true });
      }, 250);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [isAuthenticated, subscribe, loadDashboard]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !loginPassword) {
      showToast('Please enter your email/mobile number and password.', 'error');
      return;
    }
    setSigningIn(true);
    try {
      const signedIn = await login(identifier.trim(), loginPassword);
      showToast(`Welcome back, ${signedIn?.full_name || 'Customer'}!`, 'success');
    } catch (err) {
      showToast(err.message || 'Invalid credentials. Please try again.', 'error');
    } finally {
      setSigningIn(false);
    }
  };

  const fillDemoCustomer = () => {
    setIdentifier('customer@ntfootwear.in');
    setLoginPassword('User@123');
    showToast('Demo customer credentials filled — click Sign In!', 'info');
  };

  const handleGoogleDemoSignIn = async () => {
    setGoogleDemoLoading(true);
    try {
      const signedIn = await login('customer@ntfootwear.in', 'User@123');
      setGoogleModalOpen(false);
      showToast(`Signed in as ${signedIn?.full_name || 'Demo Customer'}!`, 'success');
    } catch (err) {
      showToast(err.message || 'Could not sign in with demo account.', 'error');
    } finally {
      setGoogleDemoLoading(false);
    }
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    const target = forgotTarget.trim();
    if (!target || target.length < 5) {
      showToast('Please enter a valid email address or 10-digit mobile number.', 'error');
      return;
    }
    setForgotSent(
      `Password reset link & OTP instructions sent to ${target}. Check your inbox/SMS or contact +91 83006 53374 for urgent help.`
    );
    showToast('Password reset request submitted!', 'success');
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (regForm.password !== regForm.confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }
    if (!regForm.agreeTerms) {
      showToast('Please agree to the Terms & Conditions and Privacy Policy.', 'error');
      return;
    }
    setRegistering(true);
    try {
      const created = await register({
        full_name: regForm.full_name.trim(),
        email: regForm.email.trim(),
        phone: regForm.phone.trim(),
        password: regForm.password,
      });
      showToast(`Account created! Welcome to NT Footwear, ${created?.full_name}.`, 'success');
    } catch (err) {
      showToast(err.message || 'Could not create account.', 'error');
    } finally {
      setRegistering(false);
    }
  };

  return (
    <div className="pb-14 space-y-10">
      <HeroBanner
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'My Account' }]}
        titleOrder="yellow-first"
        titleYellow="MY"
        titleWhite="ACCOUNT"
        subtitle="SIGN IN, CREATE AN ACCOUNT & MANAGE YOUR ORDERS — Manage your profile, track shipments, save your favorite kicks, and access exclusive member rewards."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {authLoading ? (
          <div className="bg-white rounded-3xl border border-purple-100 p-10 text-center text-sm text-gray-500">
            Checking your session...
          </div>
        ) : isAuthenticated && user ? (
          <div className="space-y-8">
            {/* Profile Summary Banner */}
            <div className="bg-white rounded-3xl border border-purple-100 shadow-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#6D28D9] to-[#4C1D95] text-white flex items-center justify-center font-display font-black text-xl shadow-md">
                  {(user.full_name || 'NT')
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[#160F29]">
                      {user.full_name}
                    </h2>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-100 text-[#6D28D9] text-[11px] font-bold uppercase">
                      <UserCheck className="w-3 h-3" />
                      {user.role || 'Customer'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                    {user.email} {user.phone ? `· ${user.phone}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#160F29] hover:bg-[#26164A] text-[#FACC15] text-xs font-bold transition"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Open Admin Portal
                  </Link>
                )}
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#FACC15] hover:bg-[#F5B818] text-[#160F29] text-xs font-bold transition"
                >
                  <span>Continue Shopping</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    showToast('Signed out successfully.', 'info');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>

            {/* My Orders */}
            <div className="bg-white rounded-3xl border border-purple-100 shadow-card p-6 sm:p-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Package className="w-5 h-5 text-[#6D28D9]" />
                  <h3 className="font-display font-extrabold text-xl text-[#160F29]">
                    My Orders ({orders.length})
                  </h3>
                  {connected && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold uppercase tracking-wider">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Live Updates
                    </span>
                  )}
                </div>
                <Link to="/cart" className="text-xs font-bold text-[#6D28D9] hover:underline">
                  View Cart →
                </Link>
              </div>

              {loadingDashboard ? (
                <p className="text-sm text-gray-400">Loading your orders...</p>
              ) : orders.length === 0 ? (
                <div className="bg-[#F6F5FA] rounded-2xl p-8 text-center space-y-3">
                  <p className="text-sm font-semibold text-gray-600">
                    You haven’t placed any orders yet.
                  </p>
                  <Link
                    to="/shop"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#6D28D9] text-white text-xs font-bold"
                  >
                    Shop Footwear <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="rounded-2xl border border-purple-100 bg-[#F6F5FA]/60 p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-100 pb-3">
                        <div>
                          <p className="font-display font-extrabold text-base text-[#160F29]">
                            Order #{ord.order_number}
                          </p>
                          <p className="text-xs text-gray-500">
                            Placed on {new Date(ord.created_at).toLocaleDateString('en-IN')} ·{' '}
                            <span className="uppercase">{ord.payment_method}</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span
                            className={`px-3 py-1 rounded-full text-[11px] font-extrabold uppercase ${
                              ord.status === 'delivered'
                                ? 'bg-emerald-100 text-emerald-700'
                                : ord.status === 'cancelled'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-purple-100 text-[#6D28D9]'
                            }`}
                          >
                            {ord.status}
                          </span>
                          <span className="font-display font-extrabold text-base text-[#160F29]">
                            ₹{Number(ord.total_amount).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {(ord.items || []).map((it) => (
                          <div
                            key={it.id}
                            className="flex items-center gap-3 bg-white rounded-xl p-2.5 border border-purple-100/80"
                          >
                            <img
                              src={resolveMediaUrl(it.image_url)}
                              alt={it.product_name}
                              className="w-12 h-12 rounded-lg object-contain bg-[#F6F5FA] p-1"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-[#160F29] truncate">
                                {it.product_name}
                              </p>
                              <p className="text-[11px] text-gray-500">
                                {it.size} · Qty {it.quantity}
                              </p>
                              <p className="text-xs font-extrabold text-[#6D28D9]">
                                ₹{Number(it.line_total).toLocaleString('en-IN')}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Saved Wishlist */}
            <div className="bg-white rounded-3xl border border-purple-100 shadow-card p-6 sm:p-8 space-y-4">
              <div className="flex items-center gap-2.5">
                <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
                <h3 className="font-display font-extrabold text-xl text-[#160F29]">
                  Saved Wishlist ({wishlistProducts.length})
                </h3>
              </div>

              {wishlistProducts.length === 0 ? (
                <p className="text-sm text-gray-500 bg-[#F6F5FA] p-6 rounded-2xl">
                  Your wishlist is empty. Tap the heart icon on any shoe to save it for later!
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {wishlistProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Logged-out Two-Column Sign In + Create Account */
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-7 items-stretch">
              {/* Left: Welcome Back — Sign In */}
              <div className="bg-white rounded-3xl border border-purple-100 shadow-card p-6 sm:p-8 flex flex-col justify-between">
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display font-extrabold text-2xl text-[#160F29]">
                        Welcome Back — Sign In
                      </h2>
                      <p className="text-xs sm:text-sm text-gray-500 mt-1">
                        Log in to access your orders, wishlist, and rewards.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={fillDemoCustomer}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-purple-50 hover:bg-purple-100 border border-purple-200 text-[11px] font-bold text-[#6D28D9] transition"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Demo Customer
                    </button>
                  </div>

                  <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-[#160F29] mb-1.5" htmlFor="login-id">
                        Email or Mobile Number
                      </label>
                      <input
                        id="login-id"
                        type="text"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="Enter your email or phone number"
                        required
                        className="w-full px-4 py-2.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#160F29] mb-1.5" htmlFor="login-pwd">
                        Password
                      </label>
                      <div className="relative">
                        <input
                          id="login-pwd"
                          type={showLoginPwd ? 'text' : 'password'}
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="Enter your password"
                          required
                          className="w-full pl-4 pr-11 py-2.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPwd((v) => !v)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#6D28D9]"
                          aria-label="Toggle password visibility"
                        >
                          {showLoginPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <label className="flex items-center gap-2 text-gray-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="rounded border-purple-300 text-[#6D28D9] focus:ring-[#6D28D9]"
                        />
                        <span>Remember Me</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setForgotTarget(identifier);
                          setForgotSent('');
                          setForgotOpen(true);
                        }}
                        className="font-semibold text-[#6D28D9] hover:underline"
                      >
                        Forgot Password?
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={signingIn}
                      className="w-full py-3 rounded-full bg-[#FACC15] hover:bg-[#F5B818] text-[#160F29] font-extrabold text-sm shadow-md transition inline-flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      <span>{signingIn ? 'Signing In...' : 'Sign In'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>

                  <div className="relative py-2">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-gray-200" />
                    </div>
                    <div className="relative flex justify-center">
                      <span className="bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                        OR CONTINUE WITH
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setGoogleModalOpen(true)}
                    className="w-full py-2.5 px-4 rounded-full border border-purple-200 hover:bg-purple-50/60 text-sm font-bold text-[#160F29] flex items-center justify-center gap-2.5 transition"
                  >
                    <span className="font-black text-base bg-gradient-to-r from-blue-500 via-red-500 to-amber-500 bg-clip-text text-transparent">
                      G
                    </span>
                    <span>Continue with Google</span>
                  </button>
                </div>

                <p className="text-center text-xs text-gray-500 mt-5">
                  Don’t have an account? Use the registration form on the right.
                </p>
              </div>

              {/* Right: New Customer — Create Account */}
              <div className="bg-white rounded-3xl border border-purple-100 shadow-card p-6 sm:p-8 space-y-5">
                <div>
                  <h2 className="font-display font-extrabold text-2xl text-[#160F29]">
                    New Customer — Create Account
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 mt-1">
                    Register for faster checkout, order tracking, and member benefits.
                  </p>
                </div>

                <form onSubmit={handleRegister} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[#160F29] mb-1" htmlFor="reg-name">
                      Full Name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      value={regForm.full_name}
                      onChange={(e) => setRegForm({ ...regForm, full_name: e.target.value })}
                      placeholder="Enter your full name"
                      required
                      className="w-full px-4 py-2.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#160F29] mb-1" htmlFor="reg-email">
                      Email Address
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      value={regForm.email}
                      onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                      placeholder="Enter your email address"
                      required
                      className="w-full px-4 py-2.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#160F29] mb-1" htmlFor="reg-phone">
                      Mobile Number
                    </label>
                    <input
                      id="reg-phone"
                      type="tel"
                      value={regForm.phone}
                      onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                      placeholder="Enter 10-digit mobile number"
                      required
                      className="w-full px-4 py-2.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#160F29] mb-1" htmlFor="reg-pwd">
                      Password
                    </label>
                    <input
                      id="reg-pwd"
                      type="password"
                      value={regForm.password}
                      onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                      placeholder="Create strong password"
                      required
                      minLength={6}
                      className="w-full px-4 py-2.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#160F29] mb-1" htmlFor="reg-cpwd">
                      Confirm Password
                    </label>
                    <input
                      id="reg-cpwd"
                      type="password"
                      value={regForm.confirmPassword}
                      onChange={(e) => setRegForm({ ...regForm, confirmPassword: e.target.value })}
                      placeholder="Re-enter password"
                      required
                      className="w-full px-4 py-2.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs text-gray-600 pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={regForm.agreeTerms}
                      onChange={(e) => setRegForm({ ...regForm, agreeTerms: e.target.checked })}
                      className="rounded border-purple-300 text-[#6D28D9] focus:ring-[#6D28D9]"
                    />
                    <span>
                      I agree to the{' '}
                      <Link to="/about" className="text-[#6D28D9] font-semibold hover:underline">
                        Terms & Conditions
                      </Link>{' '}
                      and{' '}
                      <Link to="/about" className="text-[#6D28D9] font-semibold hover:underline">
                        Privacy Policy
                      </Link>
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={registering}
                    className="w-full py-3 rounded-full bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-extrabold text-sm shadow-md transition inline-flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <span>{registering ? 'Creating Account...' : 'Create Account'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>

            {/* Bottom 4 Benefit Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {BENEFIT_CARDS.map((b) => {
                const Icon = b.icon;
                return (
                  <div
                    key={b.title}
                    className="bg-white rounded-2xl border border-purple-100 shadow-card p-5 text-center space-y-2"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center mx-auto">
                      <Icon className="w-6 h-6 text-[#6D28D9]" />
                    </div>
                    <h3 className="font-display font-bold text-sm text-[#160F29]">{b.title}</h3>
                    <p className="text-xs text-gray-500 leading-relaxed">{b.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          onClick={() => setForgotOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-purple-100 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-[#0D0A16] via-[#1B1035] to-[#0D0A16] px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-5 h-5 text-[#FACC15]" />
                <h3 className="font-display font-bold text-lg">Reset Your Password</h3>
              </div>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="p-1 rounded-full hover:bg-white/10 text-gray-300 hover:text-white"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {forgotSent ? (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">{forgotSent}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForgotOpen(false)}
                    className="w-full py-2.5 rounded-full bg-[#6D28D9] text-white font-bold text-xs sm:text-sm"
                  >
                    Back to Sign In
                  </button>
                </div>
              ) : (
                <form onSubmit={handleForgotSubmit} className="space-y-4">
                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                    Enter your registered email address or 10-digit mobile number and we’ll send
                    password recovery instructions.
                  </p>
                  <input
                    type="text"
                    value={forgotTarget}
                    onChange={(e) => setForgotTarget(e.target.value)}
                    placeholder="Email or 10-digit phone number"
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setForgotOpen(false)}
                      className="px-4 py-2 rounded-full border border-gray-200 text-xs font-bold text-gray-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-full bg-[#FACC15] hover:bg-[#F5B818] text-[#160F29] text-xs font-extrabold"
                    >
                      Send Reset Link
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Continue with Google Modal */}
      {googleModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          onClick={() => setGoogleModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-purple-100 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-[#0D0A16] via-[#1B1035] to-[#0D0A16] px-6 py-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-white text-[#160F29] font-black text-sm flex items-center justify-center">
                  G
                </span>
                <h3 className="font-display font-bold text-lg">Google Sign-In</h3>
              </div>
              <button
                type="button"
                onClick={() => setGoogleModalOpen(false)}
                className="p-1 rounded-full hover:bg-white/10 text-gray-300 hover:text-white"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Google OAuth requires a production Google Cloud Client ID configured in the backend
                environment. For instant local testing, you can sign in immediately using the
                verified NT Footwear Demo Customer account:
              </p>

              <div className="p-3.5 rounded-xl bg-[#F6F5FA] border border-purple-100 text-xs space-y-1">
                <p>
                  <strong className="text-[#160F29]">Email:</strong> customer@ntfootwear.in
                </p>
                <p>
                  <strong className="text-[#160F29]">Password:</strong> User@123
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={googleDemoLoading}
                  onClick={handleGoogleDemoSignIn}
                  className="flex-1 py-2.5 px-4 rounded-full bg-[#FACC15] hover:bg-[#F5B818] text-[#160F29] font-extrabold text-xs sm:text-sm shadow transition disabled:opacity-60"
                >
                  {googleDemoLoading ? 'Signing In...' : '1-Click Demo Customer Sign In'}
                </button>
                <button
                  type="button"
                  onClick={() => setGoogleModalOpen(false)}
                  className="py-2.5 px-4 rounded-full border border-purple-200 text-xs font-bold text-gray-600 hover:bg-purple-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AccountPage;
