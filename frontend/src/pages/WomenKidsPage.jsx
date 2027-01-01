import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { resolveMediaUrl } from '../api/client';
import HeroBanner from '../components/HeroBanner';
import CatalogView from '../components/CatalogView';

const QUICK_CARDS = [
  {
    id: 'womens-sneakers',
    label: "Women's Sneakers",
    category: ['women'],
    style: ['sneakers'],
    image: '/media/shoes/nt-rf-004.png',
    bg: 'from-[#FCE7F3] to-[#FBCFE8]/70',
  },
  {
    id: 'womens-flats',
    label: "Women's Flats & Heels",
    category: ['women'],
    style: ['flats', 'casual'],
    image: '/media/shoes/nt-wf-018.png',
    bg: 'from-[#F5EFE6] to-[#EADBC8]/70',
  },
  {
    id: 'kids-sports',
    label: "Kids' Sports & Play",
    category: ['kids'],
    style: ['running', 'sneakers'],
    image: '/media/shoes/nt-kt-009.png',
    bg: 'from-[#E0F2FE] to-[#BAE6FD]/70',
  },
  {
    id: 'kids-casual',
    label: "Kids' Everyday Casual",
    category: ['kids'],
    style: ['casual', 'school'],
    image: '/media/shoes/nt-kp-021.png',
    bg: 'from-[#FEF3C7] to-[#FDE68A]/70',
  },
];

const WOMEN_KIDS_STYLES = [
  { value: 'sneakers', label: 'Sneakers' },
  { value: 'running', label: 'Athletic & Running' },
  { value: 'flats', label: 'Flats & Sandals' },
  { value: 'school', label: 'School Shoes' },
  { value: 'casual', label: 'Casual & Slip-Ons' },
];

export function WomenKidsPage() {
  const [searchParams] = useSearchParams();
  const collectionParam = searchParams.get('collection');
  const catalogRef = useRef(null);

  const [activeCard, setActiveCard] = useState('');
  const [externalFilters, setExternalFilters] = useState(() => {
    if (collectionParam === 'women') return { category: ['women'] };
    if (collectionParam === 'kids') return { category: ['kids'] };
    return { category: ['women', 'kids'] };
  });

  useEffect(() => {
    if (collectionParam === 'women') {
      setExternalFilters({ category: ['women'], style: [] });
      setActiveCard('');
    } else if (collectionParam === 'kids') {
      setExternalFilters({ category: ['kids'], style: [] });
      setActiveCard('');
    }
  }, [collectionParam]);

  const handleHeroCollection = (col) => {
    setActiveCard('');
    setExternalFilters({ category: [col], style: [] });
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleQuickCard = (card) => {
    const isSame = activeCard === card.id;
    setActiveCard(isSame ? '' : card.id);
    setExternalFilters(
      isSame
        ? { category: ['women', 'kids'], style: [] }
        : { category: card.category, style: card.style }
    );
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="pb-12">
      <HeroBanner
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Women & Kids' }]}
        titleOrder="yellow-first"
        titleYellow="WOMEN"
        titleWhite="& KIDS"
        subtitle="Trendy, Comfortable & Playful Footwear for All Ages"
        ctas={[
          { label: 'Shop Women', onClick: () => handleHeroCollection('women') },
          { label: 'Shop Kids', onClick: () => handleHeroCollection('kids'), variant: 'outline' },
        ]}
      />

      {/* 4 Quick Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {QUICK_CARDS.map((card) => {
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
                    backgroundImage: 'radial-gradient(rgba(109,40,217,0.13) 1px, transparent 1px)',
                    backgroundSize: '12px 12px',
                  }}
                />
                <div className="relative w-full h-28 sm:h-32 flex items-center justify-center">
                  <div className="pointer-events-none absolute w-24 h-24 rounded-full bg-white/80 blur-xl" />
                  <div className="pointer-events-none absolute w-24 h-24 rounded-full border border-white/80" />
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
          lockedFilters={{ collection: 'women-kids' }}
          initialFilters={{
            category:
              collectionParam === 'women'
                ? ['women']
                : collectionParam === 'kids'
                ? ['kids']
                : ['women', 'kids'],
          }}
          filterSections={['collection', 'style', 'age_group', 'size', 'price', 'color']}
          styleOptions={WOMEN_KIDS_STYLES}
          sizePreset="women_kids"
          priceMin={799}
          priceMax={4999}
          defaultSort="best_seller"
          itemLabel="Products"
          externalFilters={externalFilters}
        />
      </div>
    </div>
  );
}

export default WomenKidsPage;
