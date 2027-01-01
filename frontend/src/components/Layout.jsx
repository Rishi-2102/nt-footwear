import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Truck,
  Search,
  User,
  ShoppingCart,
  Menu,
  X,
  Mail,
  ShieldCheck,
  Facebook,
  Instagram,
  Youtube,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import TrackOrderModal from './TrackOrderModal';
import SizeGuideModal from './SizeGuideModal';
import ProductDetailModal from './ProductDetailModal';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { productsApi, resolveMediaUrl, supportApi } from '../api/client';

const LayoutModalContext = createContext({
  openTrackOrder: () => {},
  openSizeGuide: () => {},
});

export function useLayoutModals() {
  return useContext(LayoutModalContext);
}

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop' },
  { to: '/men', label: 'Men' },
  { to: '/women-kids', label: 'Women & Kids' },
  { to: '/new-arrivals', label: 'New Arrivals' },
  { to: '/best-sellers', label: 'Best Sellers' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact Us' },
];

export default function Layout({ children }) {
  const { user, isAuthenticated } = useAuth();
  const { itemCount, showToast } = useCart();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const searchReqRef = useRef(0);

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const [trackOrderOpen, setTrackOrderOpen] = useState(false);
  const [trackInitialOrderNumber, setTrackInitialOrderNumber] = useState('');
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  useEffect(() => {
    const onTrack = (e) => {
      const code = e?.detail?.orderNumber || '';
      setTrackInitialOrderNumber(code);
      setTrackOrderOpen(true);
    };
    const onSize = () => setSizeGuideOpen(true);
    window.addEventListener('nt:open-track-order', onTrack);
    window.addEventListener('nt:open-size-guide', onSize);
    return () => {
      window.removeEventListener('nt:open-track-order', onTrack);
      window.removeEventListener('nt:open-size-guide', onSize);
    };
  }, []);

  // Live search autocomplete (debounced 220ms)
  useEffect(() => {
    const q = searchText.trim();
    if (!searchOpen || !q) {
      setSearchResults([]);
      setSearching(false);
      return undefined;
    }

    const reqId = ++searchReqRef.current;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await productsApi.list({ search: q, page_size: 5 });
        if (reqId === searchReqRef.current) {
          setSearchResults(res?.results || []);
        }
      } catch {
        if (reqId === searchReqRef.current) {
          setSearchResults([]);
        }
      } finally {
        if (reqId === searchReqRef.current) {
          setSearching(false);
        }
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [searchOpen, searchText]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchText.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    const email = newsletterEmail.trim();
    if (!email) {
      showToast('Please enter your email address.', 'error');
      return;
    }
    setSubscribing(true);
    try {
      const res = await supportApi.subscribeNewsletter(email);
      showToast(res.message || 'Subscribed to NT Footwear updates!', 'success');
      setNewsletterEmail('');
    } catch (err) {
      showToast(err.message || 'Failed to subscribe.', 'error');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <LayoutModalContext.Provider
      value={{
        openTrackOrder: (orderNumber = '') => {
          setTrackInitialOrderNumber(typeof orderNumber === 'string' ? orderNumber : '');
          setTrackOrderOpen(true);
        },
        openSizeGuide: () => setSizeGuideOpen(true),
      }}
    >
      <div className="min-h-screen flex flex-col bg-[#F6F5FA] text-[#160F29]">
        {/* Top Announcement Bar */}
        <div className="bg-[#0D0A16] text-white text-[11px] sm:text-xs py-2 border-b border-purple-950">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-medium">
              <Truck className="w-3.5 h-3.5 text-[#FACC15]" />
              <span>Free Shipping on Orders Above ₹999</span>
            </div>

            <div className="hidden md:flex items-center gap-3 text-purple-200/90 font-medium">
              <span>Step into Style</span>
              <span className="text-purple-500">|</span>
              <span>Walk with Confidence</span>
            </div>

            <div className="flex items-center gap-2.5 text-gray-300">
              <a href="#footer" aria-label="Facebook" className="hover:text-[#FACC15] transition">
                <Facebook className="w-3.5 h-3.5" />
              </a>
              <a href="#footer" aria-label="Instagram" className="hover:text-[#FACC15] transition">
                <Instagram className="w-3.5 h-3.5" />
              </a>
              <a href="#footer" aria-label="YouTube" className="hover:text-[#FACC15] transition">
                <Youtube className="w-3.5 h-3.5" />
              </a>
              <a
                href="#footer"
                aria-label="X"
                className="text-[11px] font-bold hover:text-[#FACC15] transition leading-none"
              >
                𝕏
              </a>
            </div>
          </div>
        </div>

        {/* Sticky Main Navbar */}
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-purple-100/80 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <Link to="/" className="shrink-0">
              <BrandLogo variant="light" />
            </Link>

            {/* Desktop Nav Links */}
            <nav className="hidden xl:flex items-center gap-1">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-all whitespace-nowrap ${
                      isActive
                        ? 'bg-[#6D28D9] text-white shadow-sm'
                        : 'text-[#160F29] hover:text-[#6D28D9] hover:bg-purple-50'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            {/* Right Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                className="p-2 rounded-full text-[#160F29] hover:bg-purple-50 hover:text-[#6D28D9] transition"
                aria-label="Search shoes"
              >
                <Search className="w-5 h-5" />
              </button>

              <Link
                to="/account"
                className="relative p-2 rounded-full text-[#160F29] hover:bg-purple-50 hover:text-[#6D28D9] transition"
                aria-label="My Account"
                title={isAuthenticated ? user?.full_name : 'Sign In / Account'}
              >
                <User className="w-5 h-5" />
                {isAuthenticated && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white" />
                )}
              </Link>

              <Link
                to="/cart"
                className="relative p-2 rounded-full text-[#160F29] hover:bg-purple-50 hover:text-[#6D28D9] transition"
                aria-label="Shopping Cart"
              >
                <ShoppingCart className="w-5 h-5" />
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#6D28D9] text-white text-[10px] font-extrabold flex items-center justify-center">
                  {itemCount}
                </span>
              </Link>

              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#F6F5FA] hover:bg-purple-100 text-[#6D28D9] border border-purple-200/80 transition ml-1"
                title="NT Footwear Admin Portal"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin</span>
              </Link>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="xl:hidden p-2 rounded-full text-[#160F29] hover:bg-purple-50"
                aria-label="Toggle Menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Search Expandable Strip + Live Autocomplete */}
          {searchOpen && (
            <div className="border-t border-purple-100 bg-[#F6F5FA] py-3 px-4">
              <div className="max-w-2xl mx-auto relative">
                <form
                  onSubmit={handleSearchSubmit}
                  className="flex items-center gap-2"
                >
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      placeholder="Search sneakers, running shoes, boots, SKU..."
                      autoFocus
                      className="w-full pl-10 pr-9 py-2 rounded-full border border-purple-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                    />
                    {searching && (
                      <Loader2 className="w-4 h-4 text-[#6D28D9] animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
                    )}
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-full bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-bold transition"
                  >
                    Search
                  </button>
                </form>

                {searchText.trim() && (
                  <div className="mt-2 bg-white rounded-2xl border border-purple-100 shadow-xl overflow-hidden divide-y divide-gray-100">
                    {searching && searchResults.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-gray-500">Searching NT Footwear catalog...</div>
                    ) : searchResults.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-gray-500">
                        No instant matches for “{searchText.trim()}”. Press Search to browse all shoes.
                      </div>
                    ) : (
                      <>
                        {searchResults.map((item) => {
                          const statusColor =
                            item.stock_status === 'Out of Stock'
                              ? 'bg-red-100 text-red-700'
                              : item.stock_status === 'Low Stock'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-700';
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                setQuickViewProduct(item);
                              }}
                              className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-purple-50/70 transition text-left"
                            >
                              <img
                                src={resolveMediaUrl(item.image_url)}
                                alt={item.name}
                                className="w-11 h-11 rounded-lg object-contain bg-[#F6F5FA] p-1 shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-[#160F29] truncate">{item.name}</p>
                                <p className="text-[11px] text-gray-500 uppercase">
                                  {item.category} · {item.style} · {item.sku}
                                </p>
                              </div>
                              <div className="text-right shrink-0 space-y-1">
                                <p className="text-sm font-extrabold text-[#160F29]">
                                  ₹{Number(item.price || 0).toLocaleString('en-IN')}
                                </p>
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${statusColor}`}
                                >
                                  {item.stock_status || 'In Stock'}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={handleSearchSubmit}
                          className="w-full px-4 py-2.5 bg-[#F6F5FA] hover:bg-purple-100/70 text-xs font-bold text-[#6D28D9] flex items-center justify-center gap-1.5 transition"
                        >
                          <span>View all results for “{searchText.trim()}”</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="xl:hidden border-t border-purple-100 bg-white px-4 py-3 space-y-1">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `block px-4 py-2 rounded-xl text-sm font-semibold ${
                      isActive ? 'bg-[#6D28D9] text-white' : 'text-[#160F29] hover:bg-purple-50'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-[#6D28D9] hover:bg-purple-50"
              >
                <ShieldCheck className="w-4 h-4" />
                Admin Portal
              </Link>
            </div>
          )}
        </header>

        {/* Main Content */}
        <main className="flex-1">{children || <Outlet />}</main>

        {/* Newsletter Bar */}
        <section className="bg-gradient-to-r from-[#4C1D95] via-[#6D28D9] to-[#4C1D95] text-white py-5">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 text-center md:text-left">
              <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5 text-[#FACC15]" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base sm:text-lg">
                  Subscribe to Our Newsletter
                </h3>
                <p className="text-xs text-purple-100/90">
                  Get the latest updates, exclusive drops, and offers straight to your inbox.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleNewsletterSubmit}
              className="w-full md:w-auto flex items-center bg-white rounded-full p-1 pl-4 shadow-md max-w-md md:min-w-[380px]"
            >
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 text-xs sm:text-sm text-[#160F29] bg-transparent focus:outline-none pr-2"
                required
              />
              <button
                type="submit"
                disabled={subscribing}
                className="px-5 py-2 rounded-full bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs sm:text-sm font-bold transition disabled:opacity-60"
              >
                {subscribing ? 'Saving...' : 'Subscribe'}
              </button>
            </form>
          </div>
        </section>

        {/* Dark Footer */}
        <footer id="footer" className="relative bg-[#0D0A16] text-gray-300 overflow-hidden">
          {/* Yellow curved/diagonal bottom accent matching mockup */}
          <div
            className="pointer-events-none absolute bottom-10 left-0 right-0 h-5 bg-gradient-to-r from-[#F5B818] via-[#FACC15] to-[#F5B818] opacity-90"
            style={{
              clipPath: 'polygon(0 65%, 28% 100%, 72% 100%, 100% 35%, 100% 100%, 0 100%)',
            }}
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8">
              {/* Brand */}
              <div className="lg:col-span-4 space-y-3">
                <BrandLogo variant="dark" />
                <p className="text-sm text-[#FACC15] font-medium">
                  Step into Style | Walk with Confidence
                </p>
                <p className="text-xs text-gray-400 leading-relaxed max-w-xs">
                  No.10, 103/7, Sundhara Vinayagar Kovil, Near S.K. Road, Ambur - 635 802,
                  Tirupattur District, Tamilnadu
                </p>
                <p className="text-xs text-gray-400">
                  +91 83006 53374 · ntfootwear585@gmail.com
                </p>
              </div>

              {/* Quick Links */}
              <div className="lg:col-span-2 space-y-2.5">
                <h4 className="font-display font-bold text-white text-sm">Quick Links</h4>
                <ul className="space-y-1.5 text-xs text-gray-400">
                  <li>
                    <Link to="/" className="hover:text-[#FACC15] transition">
                      Home
                    </Link>
                  </li>
                  <li>
                    <Link to="/shop" className="hover:text-[#FACC15] transition">
                      Shop
                    </Link>
                  </li>
                  <li>
                    <Link to="/men" className="hover:text-[#FACC15] transition">
                      Men
                    </Link>
                  </li>
                  <li>
                    <Link to="/women-kids" className="hover:text-[#FACC15] transition">
                      Women & Kids
                    </Link>
                  </li>
                  <li>
                    <Link to="/new-arrivals" className="hover:text-[#FACC15] transition">
                      New Arrivals
                    </Link>
                  </li>
                  <li>
                    <Link to="/best-sellers" className="hover:text-[#FACC15] transition">
                      Best Sellers
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Customer Care */}
              <div className="lg:col-span-2 space-y-2.5">
                <h4 className="font-display font-bold text-white text-sm">Customer Care</h4>
                <ul className="space-y-1.5 text-xs text-gray-400">
                  <li>
                    <Link to="/about" className="hover:text-[#FACC15] transition">
                      About Us
                    </Link>
                  </li>
                  <li>
                    <Link to="/contact" className="hover:text-[#FACC15] transition">
                      Contact Us
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setTrackOrderOpen(true)}
                      className="hover:text-[#FACC15] transition text-left"
                    >
                      Track Order
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setSizeGuideOpen(true)}
                      className="hover:text-[#FACC15] transition text-left"
                    >
                      Size Guide
                    </button>
                  </li>
                  <li>
                    <Link to="/contact" className="hover:text-[#FACC15] transition">
                      FAQ
                    </Link>
                  </li>
                  <li>
                    <Link to="/admin" className="hover:text-[#FACC15] transition">
                      Admin Portal
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Follow Us & Payment Methods */}
              <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h4 className="font-display font-bold text-white text-sm">Follow Us</h4>
                  <div className="flex items-center gap-2.5">
                    {[
                      { icon: Facebook, label: 'Facebook' },
                      { icon: Instagram, label: 'Instagram' },
                      { icon: Youtube, label: 'YouTube' },
                    ].map(({ icon: Icon, label }) => (
                      <a
                        key={label}
                        href="#footer"
                        aria-label={label}
                        className="w-8 h-8 rounded-full bg-white text-[#0D0A16] hover:bg-[#FACC15] flex items-center justify-center transition"
                      >
                        <Icon className="w-4 h-4" />
                      </a>
                    ))}
                    <a
                      href="#footer"
                      aria-label="X"
                      className="w-8 h-8 rounded-full bg-white text-[#0D0A16] hover:bg-[#FACC15] flex items-center justify-center font-bold text-xs transition"
                    >
                      𝕏
                    </a>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="font-display font-bold text-white text-sm">Payment Methods</h4>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-1 rounded bg-white/10 border border-white/15 text-[11px] font-extrabold tracking-wider text-white">
                      VISA
                    </span>
                    <span className="inline-flex items-center px-2 py-1 rounded bg-white/10 border border-white/15">
                      <span className="w-3 h-3 rounded-full bg-red-500 inline-block" />
                      <span className="w-3 h-3 rounded-full bg-amber-400 -ml-1.5 inline-block opacity-90" />
                    </span>
                    <span className="px-2 py-1 rounded bg-white/10 border border-white/15 text-[11px] font-extrabold italic text-white">
                      UPI
                    </span>
                    <span className="px-2 py-1 rounded bg-white/10 border border-white/15 text-[11px] font-bold text-sky-300">
                      PayPal
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="relative bg-[#07050D] border-t border-white/10 py-3.5">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-gray-400">
              <span>© 2026 NT Footwear. All Rights Reserved.</span>
              <div className="flex items-center gap-3">
                <Link to="/about" className="hover:text-white transition">
                  Privacy Policy
                </Link>
                <span>|</span>
                <Link to="/about" className="hover:text-white transition">
                  Terms & Conditions
                </Link>
                <span>|</span>
                <Link to="/contact" className="hover:text-white transition">
                  Return Policy
                </Link>
              </div>
            </div>
          </div>
        </footer>

        <TrackOrderModal
          isOpen={trackOrderOpen}
          initialOrderNumber={trackInitialOrderNumber}
          onClose={() => {
            setTrackOrderOpen(false);
            setTrackInitialOrderNumber('');
          }}
        />
        <SizeGuideModal isOpen={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />
        <ProductDetailModal
          product={quickViewProduct}
          isOpen={Boolean(quickViewProduct)}
          onClose={() => setQuickViewProduct(null)}
        />
      </div>
    </LayoutModalContext.Provider>
  );
}
