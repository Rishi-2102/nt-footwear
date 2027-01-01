import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import HeroBanner from '../components/HeroBanner';
import CatalogView from '../components/CatalogView';

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('search') || '';
  const initialCategory = searchParams.get('category');
  const initialDiscount = searchParams.get('min_discount');

  const initialFilters = {
    category: initialCategory ? initialCategory.split(',').filter(Boolean) : [],
    min_discount: initialDiscount || '',
  };

  const clearSearch = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('search');
    setSearchParams(next);
  };

  return (
    <div className="pb-12">
      <HeroBanner
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'All Shoes' }]}
        titleOrder="white-first"
        titleWhite="ALL SHOES"
        titleYellow="COLLECTION"
        subtitle="Explore our complete footwear range — high-top sneakers, athletic runners, handcrafted leather formals, cushioned flats, and kids' everyday kicks."
        badge="FREE SHIPPING ABOVE ₹999"
        ctas={[
          { label: 'New Drops 2026', to: '/new-arrivals' },
          { label: 'Best Sellers', to: '/best-sellers', variant: 'outline' },
        ]}
      />

      {searchQuery && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-purple-200 shadow-sm text-xs font-semibold text-[#160F29]">
            <span>
              Search results for: <strong className="text-[#6D28D9]">“{searchQuery}”</strong>
            </span>
            <button
              type="button"
              onClick={clearSearch}
              className="p-0.5 rounded-full hover:bg-purple-100 text-gray-500 hover:text-[#160F29]"
              aria-label="Clear search query"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <CatalogView
        initialFilters={initialFilters}
        filterSections={['category', 'size', 'price', 'color', 'style']}
        searchQuery={searchQuery}
        itemLabel="Shoes"
        showReviewCount
      />
    </div>
  );
}

export default ShopPage;
