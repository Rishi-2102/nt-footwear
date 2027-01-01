import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutGrid, List, SlidersHorizontal, X, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { productsApi } from '../api/client';
import { useRealtime } from '../context/RealtimeContext';
import FilterSidebar from './FilterSidebar';
import ProductCard from './ProductCard';

const DEFAULT_SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest First' },
  { value: 'best_seller', label: 'Most Popular' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
];

export default function CatalogView({
  lockedFilters = {},
  initialFilters = {},
  filterSections = ['category', 'size', 'price', 'color', 'style'],
  categoryOptions,
  styleOptions,
  sizePreset = 'adult',
  priceMin = 799,
  priceMax = 8999,
  sortOptions = DEFAULT_SORT_OPTIONS,
  defaultSort = 'featured',
  pageSize = 9,
  itemLabel = 'products',
  showReviewCount = false,
  searchQuery = '',
  externalFilters = null,
}) {
  const [filters, setFilters] = useState({
    category: [],
    style: [],
    size: [],
    color: [],
    age_group: [],
    badge: [],
    arrival_days: '',
    min_rating: '',
    min_discount: '',
    collection: '',
    max_price: priceMax,
    ...initialFilters,
  });

  const [sort, setSort] = useState(defaultSort);
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [products, setProducts] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestIdRef = useRef(0);

  const lockedKey = JSON.stringify(lockedFilters || {});
  const stableLockedFilters = useMemo(() => JSON.parse(lockedKey), [lockedKey]);

  const externalKey = externalFilters ? JSON.stringify(externalFilters) : '';

  useEffect(() => {
    if (externalKey) {
      const parsed = JSON.parse(externalKey);
      setFilters((prev) => ({ ...prev, ...parsed }));
      setPage(1);
    }
  }, [externalKey]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery]);

  const { subscribe } = useRealtime();

  const fetchProducts = useCallback(async ({ silent = false } = {}) => {
    const reqId = ++requestIdRef.current;
    if (!silent) setLoading(true);
    setError('');
    try {
      const merged = {
        ...filters,
        ...stableLockedFilters,
      };
      // If both locked and filter category exist, keep locked unless filter overrides within scope
      if (stableLockedFilters.category && filters.category?.length) {
        merged.category = filters.category;
      }
      if (stableLockedFilters.collection && filters.collection) {
        merged.collection = filters.collection;
      }

      const params = {
        category: merged.category,
        style: merged.style,
        size: merged.size,
        color: merged.color,
        age_group: merged.age_group,
        badge: merged.badge,
        arrival_days: merged.arrival_days,
        min_rating: merged.min_rating,
        min_discount: merged.min_discount,
        collection: merged.collection,
        max_price: merged.max_price && merged.max_price < priceMax ? merged.max_price : undefined,
        search: searchQuery || merged.search,
        sort,
        page,
        page_size: pageSize,
      };

      const data = await productsApi.list(params);
      if (reqId !== requestIdRef.current) return;
      setProducts(data.results || []);
      setTotalCount(data.count || 0);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      if (!silent) setError(err.message || 'Unable to load products.');
    } finally {
      if (reqId === requestIdRef.current && !silent) {
        setLoading(false);
      }
    }
  }, [filters, stableLockedFilters, priceMax, searchQuery, sort, page, pageSize]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    let timer = null;
    const unsubscribe = subscribe(['product.changed', 'stock.updated'], () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        fetchProducts({ silent: true });
      }, 300);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [subscribe, fetchProducts]);

  const handleFilterChange = (nextFilters) => {
    setFilters(nextFilters);
    setPage(1);
  };

  const handleClearAll = () => {
    setFilters({
      category: [],
      style: [],
      size: [],
      color: [],
      age_group: [],
      badge: [],
      arrival_days: '',
      min_rating: '',
      min_discount: '',
      collection: '',
      max_price: priceMax,
    });
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const startIdx = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIdx = Math.min(totalCount, page * pageSize);

  const pageNumbers = [];
  for (let i = 1; i <= totalPages; i += 1) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) {
      pageNumbers.push(i);
    } else if (pageNumbers[pageNumbers.length - 1] !== '...') {
      pageNumbers.push('...');
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block lg:col-span-3">
          <FilterSidebar
            filters={filters}
            onChange={handleFilterChange}
            onClearAll={handleClearAll}
            sections={filterSections}
            categoryOptions={categoryOptions}
            styleOptions={styleOptions}
            sizePreset={sizePreset}
            priceMin={priceMin}
            priceMax={priceMax}
          />
        </div>

        {/* Mobile Drawer */}
        {mobileFiltersOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden flex"
            onClick={() => setMobileFiltersOpen(false)}
          >
            <div
              className="w-80 max-w-[85vw] bg-[#F6F5FA] h-full overflow-y-auto p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-display font-bold text-base text-[#160F29]">Filter Shoes</span>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="p-1.5 rounded-full bg-white text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <FilterSidebar
                filters={filters}
                onChange={handleFilterChange}
                onClearAll={handleClearAll}
                sections={filterSections}
                categoryOptions={categoryOptions}
                styleOptions={styleOptions}
                sizePreset={sizePreset}
                priceMin={priceMin}
                priceMax={priceMax}
              />
            </div>
          </div>
        )}

        {/* Right Catalog Content */}
        <div className="lg:col-span-9 space-y-5">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white/70 backdrop-blur-sm px-4 py-3 rounded-2xl border border-purple-100/70">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-xs font-bold text-[#160F29]"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#6D28D9]" />
                Filters
              </button>
              <p className="text-xs sm:text-sm text-gray-600 font-medium">
                {totalCount > 0
                  ? `Showing ${startIdx}–${endIdx} of ${totalCount} ${itemLabel}`
                  : `Showing 0 ${itemLabel}`}
                {searchQuery && (
                  <span className="ml-1.5 text-[#6D28D9] font-semibold">
                    for “{searchQuery}”
                  </span>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <label className="text-xs text-gray-500 hidden sm:inline" htmlFor="catalog-sort">
                Sort by:
              </label>
              <select
                id="catalog-sort"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-1.5 rounded-xl border border-purple-200 bg-white text-xs font-semibold text-[#160F29] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
              >
                {sortOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <div className="inline-flex items-center gap-1 bg-white p-1 rounded-xl border border-purple-100">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded-lg transition ${
                    viewMode === 'grid'
                      ? 'bg-[#6D28D9] text-white'
                      : 'text-gray-400 hover:text-[#160F29]'
                  }`}
                  aria-label="Grid view"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded-lg transition ${
                    viewMode === 'list'
                      ? 'bg-[#6D28D9] text-white'
                      : 'text-gray-400 hover:text-[#160F29]'
                  }`}
                  aria-label="List view"
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Product Grid / List */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-purple-100 p-4 h-72 animate-pulse flex flex-col justify-between"
                >
                  <div className="h-44 bg-purple-50 rounded-xl" />
                  <div className="h-4 bg-purple-50 rounded w-2/3" />
                  <div className="h-9 bg-amber-100/70 rounded-full" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="bg-white rounded-2xl border border-red-200 p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-red-600">{error}</p>
              <button
                type="button"
                onClick={fetchProducts}
                className="px-5 py-2 rounded-full bg-[#6D28D9] text-white text-xs font-bold"
              >
                Retry
              </button>
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-2xl border border-purple-100 p-12 text-center space-y-3">
              <Search className="w-10 h-10 text-purple-300 mx-auto" />
              <h3 className="font-display font-bold text-lg text-[#160F29]">
                No matching footwear found
              </h3>
              <p className="text-sm text-gray-500 max-w-md mx-auto">
                Try adjusting your size, price range, or category filters to discover more NT Footwear pairs.
              </p>
              <button
                type="button"
                onClick={handleClearAll}
                className="px-5 py-2.5 rounded-full bg-[#6D28D9] text-white text-xs font-bold hover:bg-[#5B21B6] transition"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5'
                  : 'space-y-4'
              }
            >
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  viewMode={viewMode}
                  showReviewCount={showReviewCount}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-600 hover:text-[#6D28D9] disabled:opacity-40 disabled:pointer-events-none"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous
              </button>

              {pageNumbers.map((num, idx) =>
                num === '...' ? (
                  <span key={`dots-${idx}`} className="px-2 text-xs text-gray-400">
                    ...
                  </span>
                ) : (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setPage(num)}
                    className={`w-8 h-8 rounded-lg text-xs font-bold transition ${
                      page === num
                        ? 'bg-[#6D28D9] text-white shadow-sm'
                        : 'bg-white border border-purple-100 text-gray-700 hover:border-[#6D28D9]'
                    }`}
                  >
                    {num}
                  </button>
                )
              )}

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-600 hover:text-[#6D28D9] disabled:opacity-40 disabled:pointer-events-none"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
