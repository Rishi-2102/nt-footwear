import React, { useState } from 'react';
import { Heart, Star, ArrowRight } from 'lucide-react';
import { resolveMediaUrl } from '../api/client';
import { useCart, pickDefaultSize } from '../context/CartContext';
import ProductDetailModal from './ProductDetailModal';

function formatReviewCount(count) {
  if (!count) return '';
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}k reviews`;
  }
  return `${count} reviews`;
}

export default function ProductCard({
  product,
  viewMode = 'grid',
  onQuickView,
  showReviewCount = false,
}) {
  const { addToCart, isWishlisted, toggleWishlist } = useCart();
  const [modalOpen, setModalOpen] = useState(false);

  if (!product) return null;

  const wishlisted = isWishlisted(product.id);
  const priceNum = Number(product.price || 0);
  const origPriceNum = product.original_price ? Number(product.original_price) : 0;
  const ratingVal = Number(product.rating || 4.8);
  const outOfStock = Number(product.total_stock ?? 1) <= 0;

  const handleOpenDetail = () => {
    if (onQuickView) {
      onQuickView(product);
    } else {
      setModalOpen(true);
    }
  };

  const handleAdd = (e) => {
    e.stopPropagation();
    addToCart(product, pickDefaultSize(product), 1);
  };

  const handleWishlist = (e) => {
    e.stopPropagation();
    toggleWishlist(product.id, product.name);
  };

  const badgeClass =
    product.badge === 'TOP RATED'
      ? 'bg-[#F5B818] text-[#160F29]'
      : product.badge === 'LIMITED'
      ? 'bg-[#160F29] text-[#FACC15]'
      : 'bg-[#6D28D9] text-white';

  const accentHex = product.color_hex || '#7C3AED';

  if (viewMode === 'list') {
    return (
      <>
        <div
          onClick={handleOpenDetail}
          className="group bg-white rounded-2xl border border-purple-100/80 shadow-card hover:shadow-card-hover transition-all p-4 flex flex-col sm:flex-row gap-5 items-center cursor-pointer"
        >
          <div className="relative w-full sm:w-52 h-44 shoe-stage-light rounded-xl flex items-center justify-center p-4 shrink-0 overflow-hidden border border-purple-100/60">
            <div
              className="pointer-events-none absolute inset-4 rounded-full opacity-20 group-hover:opacity-35 transition-opacity duration-300 blur-xl"
              style={{ background: `radial-gradient(circle, ${accentHex} 0%, transparent 68%)` }}
            />
            <div className="pointer-events-none absolute w-32 h-32 rounded-full border border-purple-400/20 group-hover:scale-110 transition-transform duration-500" />
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-3/4 h-3.5 rounded-full bg-[#160F29]/20 blur-md group-hover:w-2/3 group-hover:opacity-75 transition-all duration-300" />
            {product.badge && (
              <span
                className={`absolute top-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider shadow-sm ${badgeClass}`}
              >
                {product.badge}
              </span>
            )}
            <img
              src={resolveMediaUrl(product.image_url)}
              alt={product.name}
              className="relative z-[1] w-full h-full object-contain drop-shadow-[0_14px_18px_rgba(22,15,41,0.18)] group-hover:-translate-y-1.5 group-hover:-rotate-3 group-hover:scale-110 transition-all duration-300 ease-out"
            />
          </div>

          <div className="flex-1 min-w-0 space-y-2 w-full">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6D28D9]">
                  {product.category} · {product.style}
                </p>
                <h3 className="font-display font-bold text-lg text-[#160F29] group-hover:text-[#6D28D9] transition-colors">
                  {product.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleWishlist}
                className="w-9 h-9 rounded-full border border-purple-100 bg-white flex items-center justify-center hover:border-purple-300 transition shrink-0"
                aria-label="Toggle wishlist"
              >
                <Heart
                  className={`w-4 h-4 ${
                    wishlisted ? 'fill-rose-500 text-rose-500' : 'text-gray-400'
                  }`}
                />
              </button>
            </div>

            <p className="text-xs text-gray-500 line-clamp-2">{product.description}</p>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-4">
                <div className="flex items-baseline gap-2">
                  <span className="font-display font-extrabold text-xl text-[#160F29]">
                    ₹{priceNum.toLocaleString('en-IN')}
                  </span>
                  {origPriceNum > priceNum && (
                    <span className="text-xs text-gray-400 line-through">
                      ₹{origPriceNum.toLocaleString('en-IN')}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <div className="flex items-center">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= Math.round(ratingVal)
                            ? 'fill-[#F5B818] text-[#F5B818]'
                            : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-semibold text-gray-600">{ratingVal.toFixed(1)}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={handleAdd}
                className="px-5 py-2.5 rounded-full bg-[#FACC15] hover:bg-[#F5B818] disabled:bg-gray-200 disabled:text-gray-400 text-[#160F29] font-bold text-xs inline-flex items-center gap-1.5 transition shadow-sm"
              >
                <span>{outOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
                {!outOfStock && <ArrowRight className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>
        {!onQuickView && (
          <ProductDetailModal
            product={product}
            isOpen={modalOpen}
            onClose={() => setModalOpen(false)}
          />
        )}
      </>
    );
  }

  return (
    <>
      <div
        onClick={handleOpenDetail}
        className="group bg-white rounded-2xl border border-purple-100/80 shadow-card hover:shadow-card-hover transition-all p-3.5 flex flex-col cursor-pointer"
      >
        {/* Image Frame */}
        <div className="relative shoe-stage-light rounded-xl h-48 sm:h-52 flex items-center justify-center p-4 overflow-hidden border border-purple-100/60">
          <div
            className="pointer-events-none absolute inset-4 rounded-full opacity-20 group-hover:opacity-35 transition-opacity duration-300 blur-xl"
            style={{ background: `radial-gradient(circle, ${accentHex} 0%, transparent 68%)` }}
          />
          <div className="pointer-events-none absolute w-36 h-36 rounded-full border border-purple-400/20 group-hover:scale-110 transition-transform duration-500" />
          <div className="pointer-events-none absolute w-24 h-24 rounded-full border border-[#F5B818]/20" />
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-3/4 h-3.5 rounded-full bg-[#160F29]/20 blur-md group-hover:w-2/3 group-hover:opacity-75 transition-all duration-300" />
          {product.badge && (
            <span
              className={`absolute top-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider shadow-sm ${badgeClass}`}
            >
              {product.badge}
            </span>
          )}
          <button
            type="button"
            onClick={handleWishlist}
            className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-white/95 border border-purple-100 shadow-sm flex items-center justify-center hover:scale-105 transition"
            aria-label="Toggle wishlist"
          >
            <Heart
              className={`w-4 h-4 ${
                wishlisted ? 'fill-rose-500 text-rose-500' : 'text-gray-400 hover:text-rose-500'
              }`}
            />
          </button>

          <img
            src={resolveMediaUrl(product.image_url)}
            alt={product.name}
            className="relative z-[1] w-full h-full object-contain drop-shadow-[0_14px_18px_rgba(22,15,41,0.18)] group-hover:-translate-y-1.5 group-hover:-rotate-3 group-hover:scale-110 transition-all duration-300 ease-out"
          />
        </div>

        {/* Details */}
        <div className="pt-3 flex-1 flex flex-col justify-between gap-2.5">
          <div>
            <h3 className="font-display font-bold text-sm sm:text-[15px] text-[#160F29] group-hover:text-[#6D28D9] transition-colors line-clamp-1">
              {product.name}
            </h3>

            <div className="flex items-center justify-between gap-2 mt-1.5">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display font-extrabold text-base text-[#160F29]">
                  ₹{priceNum.toLocaleString('en-IN')}
                </span>
                {origPriceNum > priceNum && (
                  <span className="text-[11px] text-gray-400 line-through">
                    ₹{origPriceNum.toLocaleString('en-IN')}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <div className="flex items-center">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-3 h-3 ${
                        s <= Math.round(ratingVal)
                          ? 'fill-[#F5B818] text-[#F5B818]'
                          : 'text-gray-300'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-semibold text-gray-500">
                  {ratingVal.toFixed(1)}
                  {showReviewCount && product.review_count
                    ? ` · ${formatReviewCount(product.review_count)}`
                    : ''}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={handleAdd}
            className="w-full py-2.5 px-4 rounded-full bg-[#FACC15] hover:bg-[#F5B818] disabled:bg-gray-200 disabled:text-gray-500 text-[#160F29] font-bold text-xs inline-flex items-center justify-center gap-1.5 transition shadow-sm"
          >
            <span>{outOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
            {!outOfStock && <ArrowRight className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {!onQuickView && (
        <ProductDetailModal
          product={product}
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
        />
      )}
    </>
  );
}
