import React, { useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { resolveMediaUrl } from '../api/client';
import HeroBanner from '../components/HeroBanner';
import CatalogView from '../components/CatalogView';

const MEN_STYLE_CARDS = [
  {
    id: 'sneakers',
    label: 'Sneakers',
    styles: ['sneakers'],
    image: '/media/shoes/nt-ur-002.png',
    bg: 'from-[#ECEBF4] to-[#E2E0F2]',
  },
  {
    id: 'running',
    label: 'Running',
    styles: ['running'],
    image: '/media/shoes/nt-vr-006.png',
    bg: 'from-[#F1F5F9] to-[#E2E8F0]',
  },
  {
    id: 'formal',
    label: 'Formal',
    styles: ['formal'],
    image: '/media/shoes/nt-co-010.png',
    bg: 'from-[#F3F4F6] to-[#E5E7EB]',
  },
  {
    id: 'loafers',
    label: 'Loafers & Casual',
    styles: ['loafers', 'casual'],
    image: '/media/shoes/nt-lf-012.png',
    bg: 'from-[#F3F0EB] to-[#E6DFD5]',
  },
];

const MEN_STYLE_OPTIONS = [
  { value: 'sneakers', label: 'Sneakers' },
  { value: 'running', label: 'Running' },
  { value: 'formal', label: 'Formal' },
  { value: 'training', label: 'Training & Gym' },
  { value: 'loafers', label: 'Loafers' },
  { value: 'boots', label: 'Boots' },
];

export function MenPage() {
  const catalogRef = useRef(null);
  const [activeCard, setActiveCard] = useState('');
  const [externalFilters, setExternalFilters] = useState(null);

  const handleQuickStyle = (card) => {
    const isSame = activeCard === card.id;
    setActiveCard(isSame ? '' : card.id);
    setExternalFilters({ style: isSame ? [] : card.styles });
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="pb-12">
      <HeroBanner
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: "Men's Footwear" }]}
        titleOrder="yellow-first"
        titleYellow="MEN'S"
        titleWhite="COLLECTION"
        subtitle="Power, Comfort & Street Style for Every Step"
        ctas={[{ label: 'Explore New Drops →', to: '/new-arrivals' }]}
      />

      {/* 4 Quick Style Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {MEN_STYLE_CARDS.map((card) => {
            const active = activeCard === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => handleQuickStyle(card)}
                className={`group relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#F3EEFF] via-[#FAF8FF] to-[#FEF7E2] p-4 border-2 transition-all flex flex-col items-center justify-between min-h-[180px] shadow-card hover:shadow-card-hover ${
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
          lockedFilters={{ category: ['men'] }}
          filterSections={['style', 'size', 'price', 'color', 'min_discount']}
          styleOptions={MEN_STYLE_OPTIONS}
          priceMin={1299}
          priceMax={8499}
          defaultSort="best_seller"
          itemLabel="Men's Shoes"
          externalFilters={externalFilters}
        />
      </div>
    </div>
  );
}

export default MenPage;
