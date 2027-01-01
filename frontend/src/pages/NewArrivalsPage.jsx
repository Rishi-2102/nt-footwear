import React, { useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { resolveMediaUrl } from '../api/client';
import HeroBanner from '../components/HeroBanner';
import CatalogView from '../components/CatalogView';

const NEW_DROP_CARDS = [
  {
    id: 'latest-sneakers',
    label: 'Latest Sneakers',
    filters: { style: ['sneakers'], badge: [] },
    image: '/media/shoes/nt-ap-001.png',
    bg: 'from-[#ECEBF4] to-[#E0DFF0]',
  },
  {
    id: 'running-training',
    label: 'Running & Training',
    filters: { style: ['running', 'training'], badge: [] },
    image: '/media/shoes/nt-cr-013.png',
    bg: 'from-[#F1F5F9] to-[#E2E8F0]',
  },
  {
    id: 'streetwear-casual',
    label: 'Streetwear & Casual',
    filters: { style: ['casual'], badge: [] },
    image: '/media/shoes/nt-lc-014.png',
    bg: 'from-[#F3F4F6] to-[#E5E7EB]',
  },
  {
    id: 'limited-editions',
    label: 'Limited Editions',
    filters: { style: [], badge: ['LIMITED'] },
    image: '/media/shoes/nt-vs-008.png',
    bg: 'from-[#1B1035] to-[#0D0A16]',
    dark: true,
    topTag: 'Limited',
  },
];

const NEW_STYLE_OPTIONS = [
  { value: 'sneakers', label: 'Sneakers' },
  { value: 'running', label: 'Athletic / Running' },
  { value: 'casual', label: 'Casuals' },
  { value: 'boots', label: 'High-Tops & Boots' },
  { value: 'training', label: 'Training' },
];

export function NewArrivalsPage() {
  const catalogRef = useRef(null);
  const [activeCard, setActiveCard] = useState('');
  const [externalFilters, setExternalFilters] = useState(null);

  const handleQuickCard = (card) => {
    const isSame = activeCard === card.id;
    setActiveCard(isSame ? '' : card.id);
    setExternalFilters(isSame ? { style: [], badge: [] } : card.filters);
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="pb-12">
      <HeroBanner
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'New Arrivals' }]}
        titleOrder="white-first"
        titleWhite="NEW"
        titleYellow="ARRIVALS"
        badge="DROP 2026 · FRESH KICKS & NEW TRENDS"
        subtitle="The latest drops, futuristic designs, and high-performance footwear just added to our collection."
        ctas={[
          {
            label: 'NEW DROPS WEEKLY',
            onClick: () => catalogRef.current?.scrollIntoView({ behavior: 'smooth' }),
          },
        ]}
      />

      {/* 4 Quick Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {NEW_DROP_CARDS.map((card) => {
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
                  className="pointer-events-none absolute inset-0 opacity-35"
                  style={{
                    backgroundImage: card.dark
                      ? 'radial-gradient(rgba(250,204,21,0.22) 1px, transparent 1px)'
                      : 'radial-gradient(rgba(109,40,217,0.14) 1px, transparent 1px)',
                    backgroundSize: '12px 12px',
                  }}
                />
                {card.topTag && (
                  <span className="absolute top-2.5 right-2.5 z-20 px-2.5 py-0.5 rounded-md bg-[#FACC15] text-[#160F29] text-[10px] font-extrabold uppercase">
                    {card.topTag}
                  </span>
                )}
                <div className="relative w-full h-28 sm:h-32 flex items-center justify-center">
                  <div
                    className={`pointer-events-none absolute w-24 h-24 rounded-full blur-xl ${
                      card.dark ? 'bg-purple-500/40' : 'bg-white/80'
                    }`}
                  />
                  <div
                    className={`pointer-events-none absolute w-24 h-24 rounded-full border ${
                      card.dark ? 'border-[#FACC15]/35' : 'border-purple-200/70'
                    }`}
                  />
                  <div
                    className={`pointer-events-none absolute bottom-1 w-24 h-3 rounded-full blur-sm group-hover:w-20 transition-all ${
                      card.dark ? 'bg-black/70' : 'bg-[#160F29]/15'
                    }`}
                  />
                  <img
                    src={resolveMediaUrl(card.image)}
                    alt={card.label}
                    className="relative z-10 w-[86%] h-[86%] object-contain drop-shadow-[0_14px_18px_rgba(22,15,41,0.22)] group-hover:-translate-y-1.5 group-hover:-rotate-3 group-hover:scale-110 transition-all duration-300"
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
          lockedFilters={{ collection: 'new_arrival' }}
          filterSections={['arrival_days', 'category', 'style', 'size', 'price', 'color', 'tags']}
          styleOptions={NEW_STYLE_OPTIONS}
          priceMin={1499}
          priceMax={8999}
          defaultSort="newest"
          itemLabel="New Arrivals"
          externalFilters={externalFilters}
        />
      </div>
    </div>
  );
}

export default NewArrivalsPage;
