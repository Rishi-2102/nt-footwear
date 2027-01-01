import React, { useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { resolveMediaUrl } from '../api/client';
import HeroBanner from '../components/HeroBanner';
import CatalogView from '../components/CatalogView';

const BEST_CARDS = [
  {
    id: 'top-sneakers',
    label: 'Top 10 Sneakers',
    filters: { style: ['sneakers'], min_rating: '' },
    image: '/media/shoes/nt-ap-001.png',
    bg: 'from-[#ECEBF4] to-[#E0DFF0]',
  },
  {
    id: 'best-running',
    label: 'Best Running Shoes',
    filters: { style: ['running'], min_rating: '' },
    image: '/media/shoes/nt-vr-006.png',
    bg: 'from-[#F1F5F9] to-[#E2E8F0]',
  },
  {
    id: 'all-time-favorites',
    label: 'All-Time Favorites',
    filters: { style: [], min_rating: '4.8' },
    image: '/media/shoes/nt-cw-005.png',
    bg: 'from-[#F3F4F6] to-[#E5E7EB]',
  },
  {
    id: 'most-reviewed',
    label: 'Most Reviewed',
    filters: { style: [], min_rating: '4.5' },
    image: '/media/shoes/nt-cb-003.png',
    bg: 'from-[#FEF3C7] to-[#FDE68A]/70',
  },
];

const BEST_SELLER_SORT_OPTIONS = [
  { value: 'best_seller', label: 'Most Popular' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
];

const BEST_STYLES = [
  { value: 'sneakers', label: 'Sneakers' },
  { value: 'running', label: 'Running' },
  { value: 'casual', label: 'Casual' },
  { value: 'formal', label: 'Formal' },
  { value: 'training', label: 'Training' },
];

export function BestSellersPage() {
  const catalogRef = useRef(null);
  const [activeCard, setActiveCard] = useState('');
  const [externalFilters, setExternalFilters] = useState(null);

  const handleQuickCard = (card) => {
    const isSame = activeCard === card.id;
    setActiveCard(isSame ? '' : card.id);
    setExternalFilters(isSame ? { style: [], min_rating: '' } : card.filters);
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="pb-12">
      <HeroBanner
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Best Sellers' }]}
        titleOrder="yellow-first"
        titleYellow="BEST"
        titleWhite="SELLERS"
        subtitle="MOST POPULAR · HIGHLY RATED BY THOUSANDS — Explore our most-wanted footwear collections. High demand, top ratings, and tried-and-true favorites that sell out fast."
        badge="★ TOP RATED COLLECTION"
      />

      {/* 4 Quick Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {BEST_CARDS.map((card) => {
            const active = activeCard === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => handleQuickCard(card)}
                className={`group relative overflow-hidden rounded-3xl bg-gradient-to-br ${card.bg} p-4 border-2 transition-all flex flex-col items-center justify-between min-h-[180px] shadow-card hover:shadow-card-hover ${
                  active ? 'border-[#6D28D9] ring-2 ring-purple-300' : 'border-white'
                }`}
              >
                <div
                  className="pointer-events-none absolute inset-0 opacity-40"
                  style={{
                    backgroundImage: 'radial-gradient(rgba(109,40,217,0.14) 1px, transparent 1px)',
                    backgroundSize: '12px 12px',
                  }}
                />
                <div className="relative w-full h-28 sm:h-32 flex items-center justify-center">
                  <div className="pointer-events-none absolute w-24 h-24 rounded-full bg-white/80 blur-xl" />
                  <div className="pointer-events-none absolute w-24 h-24 rounded-full border border-purple-200/70" />
                  <div className="pointer-events-none absolute bottom-1 w-24 h-3 rounded-full bg-[#160F29]/15 blur-sm group-hover:w-20 transition-all" />
                  <img
                    src={resolveMediaUrl(card.image)}
                    alt={card.label}
                    className="relative z-10 w-[86%] h-[86%] object-contain drop-shadow-[0_12px_16px_rgba(22,15,41,0.18)] group-hover:-translate-y-1.5 group-hover:-rotate-3 group-hover:scale-110 transition-all duration-300"
                  />
                </div>
                <span className="relative z-10 mt-2 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FACC15] group-hover:bg-[#F5B818] text-[#160F29] font-extrabold text-xs shadow-sm transition">
                  <span>{card.label}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div ref={catalogRef}>
        <CatalogView
          lockedFilters={{ collection: 'best_seller' }}
          filterSections={['min_rating', 'category', 'style', 'size', 'price', 'color']}
          styleOptions={BEST_STYLES}
          priceMin={1499}
          priceMax={6999}
          sortOptions={BEST_SELLER_SORT_OPTIONS}
          defaultSort="best_seller"
          showReviewCount
          itemLabel="Best Sellers"
          externalFilters={externalFilters}
        />
      </div>
    </div>
  );
}

export default BestSellersPage;
