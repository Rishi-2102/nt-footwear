import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Gem,
  ShieldCheck,
  Truck,
  Headphones,
  Star,
} from 'lucide-react';
import { productsApi, resolveMediaUrl } from '../api/client';
import ProductDetailModal from '../components/ProductDetailModal';
import { useRealtime } from '../context/RealtimeContext';

const HERO_SLIDES = [
  {
    id: 'style',
    titleLine1: 'STEP INTO',
    titleLine2: 'STYLE',
    subtitle: 'Premium Shoes for Every Step of Your Life',
    taglineLine1: 'Walk with',
    taglineLine2: 'Confidence',
    ctaLabel: 'Shop Now',
    ctaTo: '/shop',
    image: '/media/shoes/nt-ap-001.png',
    badge: 'NEW SEASON 2026',
  },
  {
    id: 'drops',
    titleLine1: 'FRESH KICKS',
    titleLine2: 'DROP 2026',
    subtitle: 'Futuristic street runners & precision-engineered sneakers just landed.',
    taglineLine1: 'Built to',
    taglineLine2: 'Stand Out',
    ctaLabel: 'Explore New Drops',
    ctaTo: '/new-arrivals',
    image: '/media/shoes/nt-cr-013.png',
    badge: 'LIMITED RELEASE',
  },
  {
    id: 'bestsellers',
    titleLine1: 'MOST LOVED',
    titleLine2: 'FAVORITES',
    subtitle: 'Trusted by 500,000+ walkers, runners & sneakerheads across India.',
    taglineLine1: 'Rated 4.9★',
    taglineLine2: 'Nationwide',
    ctaLabel: 'View Best Sellers',
    ctaTo: '/best-sellers',
    image: '/media/shoes/nt-cw-005.png',
    badge: 'TOP RATED',
  },
  {
    id: 'womenkids',
    titleLine1: 'WOMEN &',
    titleLine2: 'KIDS EDIT',
    subtitle: 'Featherlight comfort, playful hues & all-day support for every age.',
    taglineLine1: 'Comfort',
    taglineLine2: 'Every Step',
    ctaLabel: 'Shop Women & Kids',
    ctaTo: '/women-kids',
    image: '/media/shoes/nt-rf-004.png',
    badge: 'FAMILY COLLECTION',
  },
];

const CATEGORIES = [
  {
    label: 'Men',
    to: '/men',
    image: '/media/shoes/nt-ur-002.png',
    bg: 'from-[#F1ECFE] via-[#FAF8FF] to-[#E6E0FA]',
    glow: 'rgba(109, 40, 217, 0.22)',
  },
  {
    label: 'Women',
    to: '/women-kids?collection=women',
    image: '/media/shoes/nt-rf-004.png',
    bg: 'from-[#FDF2F8] via-[#FFF8FB] to-[#FCE7F3]',
    glow: 'rgba(244, 114, 182, 0.24)',
  },
  {
    label: 'Kids',
    to: '/women-kids?collection=kids',
    image: '/media/shoes/nt-kt-009.png',
    bg: 'from-[#EFF6FF] via-[#F8FBFF] to-[#DBEAFE]',
    glow: 'rgba(37, 99, 235, 0.22)',
  },
  {
    label: 'View All',
    to: '/shop',
    image: '/media/shoes/nt-ub-011.png',
    bg: 'from-[#FEF9E7] via-[#FFFDF5] to-[#FDE68A]/70',
    glow: 'rgba(245, 184, 24, 0.26)',
  },
];

const WHY_CHOOSE_US = [
  {
    icon: Gem,
    title: 'Premium Quality Shoes',
    desc: 'Breathable uppers & high-grip soles',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Payments & Shopping',
    desc: '256-bit SSL encrypted UPI & cards',
  },
  {
    icon: Truck,
    title: 'Fast & Free Delivery',
    desc: 'Free express shipping above ₹999',
  },
  {
    icon: Headphones,
    title: '24/7 Customer Support',
    desc: 'Dedicated Ambur care & easy returns',
  },
];

const TESTIMONIALS = [
  {
    name: 'Rahul K.',
    role: 'Verified Buyer · Chennai',
    quote: 'Amazing quality and stylish designs. NT Footwear is the best!',
    rating: 5,
    initials: 'RK',
    accent: 'bg-[#6D28D9] text-white',
  },
  {
    name: 'Priya S.',
    role: 'Verified Buyer · Bengaluru',
    quote: 'Super comfortable shoes. Highly recommended!',
    rating: 5,
    initials: 'PS',
    accent: 'bg-[#F5B818] text-[#160F29]',
  },
  {
    name: 'Arjun M.',
    role: 'Verified Buyer · Hyderabad',
    quote: 'Fast delivery and great service!',
    rating: 5,
    initials: 'AM',
    accent: 'bg-[#160F29] text-[#FACC15]',
  },
];

function SplitShowcaseItem({ product, onSelect }) {
  const ratingVal = Number(product.rating || 4.8);
  const glowHex = product.color_hex || '#7C3AED';
  return (
    <button
      type="button"
      onClick={() => onSelect(product)}
      className="group bg-white rounded-2xl p-2.5 border border-purple-100/90 hover:border-purple-300 shadow-sm hover:shadow-card-hover transition-all flex flex-col items-center text-center"
    >
      <div
        className="relative w-full h-28 sm:h-32 rounded-xl overflow-hidden flex items-center justify-center mb-2.5 bg-gradient-to-br from-[#F3EEFF] via-[#FAF8FF] to-[#FEF7E2]"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            backgroundImage: 'radial-gradient(rgba(109,40,217,0.14) 1px, transparent 1px)',
            backgroundSize: '12px 12px',
          }}
        />
        <div
          className="pointer-events-none absolute w-24 h-24 rounded-full blur-xl opacity-25 group-hover:opacity-45 transition-opacity"
          style={{ backgroundColor: glowHex }}
        />
        <div className="pointer-events-none absolute w-24 h-24 rounded-full border border-purple-300/40" />
        <div className="pointer-events-none absolute bottom-2 w-24 h-2.5 rounded-full bg-[#160F29]/15 blur-sm group-hover:w-20 group-hover:opacity-70 transition-all" />
        <img
          src={resolveMediaUrl(product.image_url)}
          alt={product.name}
          className="relative z-10 w-[86%] h-[86%] object-contain drop-shadow-[0_10px_14px_rgba(22,15,41,0.18)] group-hover:-translate-y-1.5 group-hover:-rotate-3 group-hover:scale-110 transition-all duration-300"
        />
      </div>
      <p className="text-xs font-semibold text-[#160F29] line-clamp-1 mb-0.5">{product.name}</p>
      <p className="font-display font-extrabold text-sm text-[#160F29]">
        ₹{Number(product.price || 0).toLocaleString('en-IN')}
      </p>
      <div className="flex items-center justify-center gap-0.5 mt-1">
        {[1, 2, 3, 4, 5].map((s) => (
          <Star
            key={s}
            className={`w-3 h-3 ${
              s <= Math.round(ratingVal) ? 'fill-[#F5B818] text-[#F5B818]' : 'text-gray-300'
            }`}
          />
        ))}
        <span className="text-[11px] font-semibold text-gray-500 ml-1">({ratingVal.toFixed(1)})</span>
      </div>
    </button>
  );
}

export function HomePage() {
  const { subscribe } = useRealtime();
  const [slideIdx, setSlideIdx] = useState(0);
  const [newArrivals, setNewArrivals] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [testimonialIdx, setTestimonialIdx] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 8000);
    return () => clearTimeout(timer);
  }, [slideIdx]);

  const fetchShowcase = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoadingProducts(true);
    try {
      const [newRes, bestRes] = await Promise.all([
        productsApi.list({ collection: 'new_arrival', sort: 'newest', page_size: 3 }),
        productsApi.list({ collection: 'best_seller', sort: 'best_seller', page_size: 3 }),
      ]);
      setNewArrivals(newRes?.results || []);
      setBestSellers(bestRes?.results || []);
    } catch {
      // keep existing items on transient error
    } finally {
      if (!silent) setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    fetchShowcase();
  }, [fetchShowcase]);

  useEffect(() => {
    let timer = null;
    const unsubscribe = subscribe(['product.changed', 'stock.updated'], () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        fetchShowcase({ silent: true });
      }, 250);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [subscribe, fetchShowcase]);

  const currentSlide = HERO_SLIDES[slideIdx];
  const rotatedTestimonials = [
    TESTIMONIALS[testimonialIdx % TESTIMONIALS.length],
    TESTIMONIALS[(testimonialIdx + 1) % TESTIMONIALS.length],
    TESTIMONIALS[(testimonialIdx + 2) % TESTIMONIALS.length],
  ];

  return (
    <div className="space-y-10 pb-12">
      {/* Hero Carousel */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0D0A16] via-[#1B1035] to-[#0D0A16] text-white">
        {/* Glows & Slashes */}
        <div
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] rounded-full opacity-55 blur-3xl"
          style={{ background: 'radial-gradient(circle, #7C3AED 0%, transparent 70%)' }}
        />
        <div
          className="pointer-events-none absolute top-0 left-0 w-36 h-16 bg-gradient-to-br from-[#FACC15] to-[#F5B818] opacity-90"
          style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
        />
        <div
          className="pointer-events-none absolute bottom-0 right-0 w-64 h-24 bg-gradient-to-tl from-[#FACC15] to-[#F5B818] opacity-95"
          style={{ clipPath: 'polygon(100% 0, 0 100%, 100% 100%)' }}
        />

        {/* Left / Right Carousel Arrows */}
        <button
          type="button"
          onClick={() => setSlideIdx((p) => (p - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
          aria-label="Previous hero slide"
          className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 items-center justify-center text-white transition"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => setSlideIdx((p) => (p + 1) % HERO_SLIDES.length)}
          aria-label="Next hero slide"
          className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 items-center justify-center text-white transition"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        <div className="relative max-w-7xl mx-auto px-6 sm:px-14 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-5 space-y-4 text-center lg:text-left transition-all duration-500">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-[#6D28D9]/80 border border-purple-400/40 text-[#FACC15]">
                {currentSlide.badge}
              </span>

              <h1 className="font-display font-black uppercase leading-[0.95] tracking-tight">
                <span className="block text-3xl sm:text-5xl text-white">
                  {currentSlide.titleLine1}
                </span>
                <span className="block text-5xl sm:text-7xl text-[#FACC15] italic mt-1">
                  {currentSlide.titleLine2}
                </span>
              </h1>

              <p className="text-sm sm:text-base text-purple-100/90 max-w-md mx-auto lg:mx-0">
                {currentSlide.subtitle}
              </p>

              <div className="pt-2">
                <Link
                  to={currentSlide.ctaTo}
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#FACC15] hover:bg-[#F5B818] text-[#160F29] font-extrabold text-sm shadow-lg transition"
                >
                  <span>{currentSlide.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Center Floating Sneaker Stage (smooth crossfade every 8s) */}
            <div className="lg:col-span-5 flex items-center justify-center relative">
              <div className="group relative w-72 h-60 sm:w-96 sm:h-72 flex items-center justify-center">
                {/* Subtle micro-dot grid flare */}
                <div
                  className="pointer-events-none absolute inset-4 rounded-full opacity-30"
                  style={{
                    backgroundImage: 'radial-gradient(rgba(250,204,21,0.35) 1px, transparent 1px)',
                    backgroundSize: '14px 14px',
                    maskImage: 'radial-gradient(circle, black 35%, transparent 72%)',
                    WebkitMaskImage: 'radial-gradient(circle, black 35%, transparent 72%)',
                  }}
                />
                {/* Radial spotlight aura */}
                <div
                  className="pointer-events-none absolute w-72 h-72 rounded-full opacity-60 blur-2xl"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(124,58,237,0.65) 0%, rgba(250,204,21,0.18) 55%, transparent 75%)',
                  }}
                />
                {/* Multi-ring neon orbital halos */}
                <div className="pointer-events-none absolute w-64 h-64 sm:w-72 sm:h-72 rounded-full border border-dashed border-[#FACC15]/45 rotate-12" />
                <div className="pointer-events-none absolute w-56 h-56 sm:w-64 sm:h-64 rounded-full border-2 border-purple-400/65 shadow-[0_0_70px_rgba(124,58,237,0.7)]" />
                <div className="pointer-events-none absolute w-44 h-44 sm:w-48 sm:h-48 rounded-full border border-white/15" />
                {/* Floating ground contact shadow */}
                <div className="pointer-events-none absolute bottom-3 w-56 h-6 rounded-full bg-black/75 blur-lg" />
                {HERO_SLIDES.map((slide, idx) => {
                  const isActive = idx === slideIdx;
                  return (
                    <img
                      key={slide.id}
                      src={resolveMediaUrl(slide.image)}
                      alt={`${slide.titleLine1} ${slide.titleLine2}`}
                      className={`absolute z-10 w-64 sm:w-80 h-52 sm:h-60 object-contain drop-shadow-[0_26px_34px_rgba(0,0,0,0.78)] transition-all duration-700 ease-out ${
                        isActive
                          ? 'opacity-100 scale-100 -rotate-12 group-hover:scale-105 group-hover:-translate-y-1'
                          : 'opacity-0 scale-95 -rotate-6 pointer-events-none'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Right Script Tagline */}
            <div className="lg:col-span-2 hidden lg:flex flex-col items-end justify-center text-right transition-all duration-500">
              <p className="font-display italic font-bold text-2xl text-white/95 leading-tight">
                {currentSlide.taglineLine1}
                <span className="block text-[#FACC15] text-3xl">{currentSlide.taglineLine2}</span>
              </p>
            </div>
          </div>

          {/* Dot Indicators */}
          <div className="flex items-center justify-center gap-2 mt-6">
            {HERO_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSlideIdx(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-2.5 rounded-full transition-all ${
                  idx === slideIdx ? 'w-7 bg-[#FACC15]' : 'w-2.5 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Shop By Category */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-center gap-4 mb-6">
          <div className="hidden sm:block h-px flex-1 bg-purple-200/70" />
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#160F29] text-center">
            Shop By{' '}
            <span className="text-[#6D28D9] border-b-4 border-[#6D28D9]/40 pb-0.5">Category</span>
          </h2>
          <div className="hidden sm:block h-px flex-1 bg-purple-200/70" />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.label}
              to={cat.to}
              className={`group relative overflow-hidden rounded-3xl bg-gradient-to-br ${cat.bg} p-4 sm:p-5 border border-white/90 shadow-card hover:shadow-card-hover transition-all flex flex-col items-center justify-between min-h-[195px] sm:min-h-[225px]`}
            >
              <div
                className="pointer-events-none absolute inset-0 opacity-45"
                style={{
                  backgroundImage: 'radial-gradient(rgba(22,15,41,0.12) 1px, transparent 1px)',
                  backgroundSize: '14px 14px',
                }}
              />
              <div className="relative w-full h-28 sm:h-32 flex items-center justify-center">
                <div
                  className="pointer-events-none absolute w-28 h-28 rounded-full blur-xl opacity-80 group-hover:scale-110 transition-transform"
                  style={{ background: `radial-gradient(circle, #FFFFFF 20%, ${cat.glow} 100%)` }}
                />
                <div className="pointer-events-none absolute w-28 h-28 rounded-full border border-white/70" />
                <div className="pointer-events-none absolute bottom-1 w-28 h-3 rounded-full bg-[#160F29]/15 blur-sm group-hover:w-24 transition-all" />
                <img
                  src={resolveMediaUrl(cat.image)}
                  alt={cat.label}
                  className="relative z-10 w-[88%] h-[88%] object-contain drop-shadow-[0_12px_16px_rgba(22,15,41,0.18)] group-hover:-translate-y-1.5 group-hover:-rotate-3 group-hover:scale-110 transition-all duration-300"
                />
              </div>
              <span className="relative z-10 mt-3 inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#FACC15] group-hover:bg-[#F5B818] text-[#160F29] font-extrabold text-xs sm:text-sm shadow-sm transition">
                <span>{cat.label}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Split New Arrivals & Best Sellers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* New Arrivals Panel */}
          <div className="bg-white rounded-3xl border border-purple-100 shadow-card overflow-hidden">
            <div className="flex items-center justify-between pr-5 border-b border-purple-100">
              <div
                className="bg-gradient-to-r from-[#4C1D95] to-[#6D28D9] text-white font-display font-extrabold text-lg sm:text-xl px-6 py-3 pr-10"
                style={{ clipPath: 'polygon(0 0, 100% 0, 88% 100%, 0 100%)' }}
              >
                New Arrivals
              </div>
              <Link
                to="/new-arrivals"
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#160F29] hover:text-[#6D28D9] transition"
              >
                <span>View All</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {loadingProducts
                ? Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-44 rounded-2xl bg-purple-50 animate-pulse" />
                  ))
                : newArrivals.map((p) => (
                    <SplitShowcaseItem key={p.id} product={p} onSelect={setSelectedProduct} />
                  ))}
            </div>
          </div>

          {/* Best Sellers Panel */}
          <div className="bg-white rounded-3xl border border-purple-100 shadow-card overflow-hidden">
            <div className="flex items-center justify-between pr-5 border-b border-purple-100">
              <div
                className="bg-gradient-to-r from-[#F5B818] to-[#FACC15] text-[#160F29] font-display font-extrabold text-lg sm:text-xl px-6 py-3 pr-10"
                style={{ clipPath: 'polygon(0 0, 100% 0, 88% 100%, 0 100%)' }}
              >
                Best Sellers
              </div>
              <Link
                to="/best-sellers"
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#160F29] hover:text-[#6D28D9] transition"
              >
                <span>View All</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {loadingProducts
                ? Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-44 rounded-2xl bg-amber-50 animate-pulse" />
                  ))
                : bestSellers.map((p) => (
                    <SplitShowcaseItem key={p.id} product={p} onSelect={setSelectedProduct} />
                  ))}
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Us & 50% OFF Promo Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Why Choose Us */}
          <div className="lg:col-span-6 bg-white rounded-3xl border border-purple-100 shadow-card p-6 flex flex-col justify-between">
            <div className="flex items-center justify-center gap-3 mb-5">
              <div className="h-px flex-1 bg-purple-100" />
              <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[#160F29]">
                Why Choose Us?
              </h2>
              <div className="h-px flex-1 bg-purple-100" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {WHY_CHOOSE_US.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex flex-col items-center text-center gap-2">
                    <div className="w-14 h-14 rounded-2xl bg-[#160F29] border-2 border-[#FACC15]/70 flex items-center justify-center shadow-sm">
                      <Icon className="w-6 h-6 text-[#FACC15]" />
                    </div>
                    <h3 className="font-display font-bold text-xs sm:text-[13px] text-[#160F29] leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-[11px] text-gray-500 leading-tight">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* UP TO 50% OFF Promo Banner */}
          <div className="group lg:col-span-6 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0D0A16] via-[#1B1035] to-[#0D0A16] text-white p-6 sm:p-8 flex items-center justify-between shadow-card">
            <div
              className="pointer-events-none absolute -right-10 -bottom-10 w-64 h-64 rounded-full opacity-40 blur-2xl"
              style={{ background: 'radial-gradient(circle, #FACC15 0%, transparent 70%)' }}
            />
            <div className="relative z-10 space-y-2.5 max-w-xs">
              <p className="text-xs font-extrabold uppercase tracking-widest text-purple-200">
                UP TO
              </p>
              <h2 className="font-display font-black text-4xl sm:text-5xl text-[#FACC15] leading-none">
                50% OFF
              </h2>
              <p className="text-sm sm:text-base font-medium text-white/90">On Selected Styles</p>
              <div className="pt-2">
                <Link
                  to="/shop?min_discount=20"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#FACC15] hover:bg-[#F5B818] text-[#160F29] font-extrabold text-xs sm:text-sm shadow-md transition"
                >
                  <span>Shop Now</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="relative z-10 hidden sm:flex items-center justify-center w-56 h-44">
              <div
                className="pointer-events-none absolute w-44 h-44 rounded-full opacity-60 blur-2xl"
                style={{
                  background:
                    'radial-gradient(circle, rgba(250,204,21,0.5) 0%, rgba(124,58,237,0.35) 60%, transparent 80%)',
                }}
              />
              <div className="pointer-events-none absolute w-40 h-40 rounded-full border border-[#FACC15]/35" />
              <div className="pointer-events-none absolute bottom-2 w-40 h-4 rounded-full bg-black/70 blur-md" />
              <img
                src="/media/shoes/nt-vs-008.png"
                alt="50% Off Selected Footwear"
                className="relative z-10 w-52 h-40 object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.75)] -rotate-12 group-hover:scale-110 group-hover:-translate-y-1 transition-all duration-300"
              />
            </div>
          </div>
        </div>
      </section>

      {/* What Our Customers Say */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-center gap-4 mb-6">
          <div className="hidden sm:block h-px flex-1 bg-purple-200/70" />
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#160F29] text-center">
            What Our Customers Say
          </h2>
          <div className="hidden sm:block h-px flex-1 bg-purple-200/70" />
        </div>

        <div className="relative flex items-center gap-3">
          <button
            type="button"
            onClick={() =>
              setTestimonialIdx((prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)
            }
            aria-label="Previous testimonial"
            className="hidden sm:flex w-9 h-9 rounded-full bg-[#6D28D9] hover:bg-[#5B21B6] text-white items-center justify-center shrink-0 shadow transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
            {rotatedTestimonials.map((t) => (
              <div
                key={t.name}
                className="bg-white rounded-2xl border border-purple-100 shadow-card p-4 sm:p-5 flex items-start gap-3.5"
              >
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center font-display font-extrabold text-sm shrink-0 shadow-sm ${t.accent}`}
                >
                  {t.initials}
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <p className="text-xs sm:text-sm text-gray-700 leading-relaxed italic">
                    “{t.quote}”
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div>
                      <p className="text-xs font-extrabold text-[#160F29]">- {t.name}</p>
                      <p className="text-[10px] text-gray-400">{t.role}</p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className="w-3.5 h-3.5 fill-[#F5B818] text-[#F5B818]"
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setTestimonialIdx((prev) => (prev + 1) % TESTIMONIALS.length)}
            aria-label="Next testimonial"
            className="hidden sm:flex w-9 h-9 rounded-full bg-[#6D28D9] hover:bg-[#5B21B6] text-white items-center justify-center shrink-0 shadow transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </section>

      <ProductDetailModal
        product={selectedProduct}
        isOpen={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}

export default HomePage;
