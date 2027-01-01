import React, { useEffect, useState } from 'react';
import { X, Heart, Star, ShoppingBag, Check, PackageCheck, MessageSquarePlus, ArrowRight } from 'lucide-react';
import { productsApi, resolveMediaUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart, pickDefaultSize } from '../context/CartContext';
import { useRealtime } from '../context/RealtimeContext';

export default function ProductDetailModal({ product, isOpen, onClose, onReviewAdded }) {
  const { user } = useAuth();
  const { addToCart, isWishlisted, toggleWishlist, showToast } = useCart();
  const { subscribe } = useRealtime();

  const [detail, setDetail] = useState(product);
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [reviews, setReviews] = useState(product?.reviews || []);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [reviewerName, setReviewerName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!isOpen || !product) return;
    setDetail(product);
    setSelectedSize(pickDefaultSize(product));
    setQuantity(1);
    setReviewerName(user?.full_name || '');

    let active = true;
    setLoadingDetail(true);
    productsApi
      .get(product.slug || product.id)
      .then((fresh) => {
        if (!active) return;
        setDetail(fresh);
        setReviews(fresh.reviews || []);
        const currentStillValid = (fresh.size_stocks || []).find(
          (s) => s.size === selectedSize && s.quantity > 0
        );
        if (!currentStillValid) {
          setSelectedSize(pickDefaultSize(fresh));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, product?.id]);

  // Live stock/price refresh while modal is open
  useEffect(() => {
    if (!isOpen || !product?.id) return undefined;
    let timer = null;
    const unsubscribe = subscribe(['product.changed', 'stock.updated'], (evt) => {
      const targetId = evt?.payload?.product_id;
      if (targetId && Number(targetId) !== Number(product.id)) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        productsApi
          .get(product.slug || product.id)
          .then((fresh) => {
            setDetail(fresh);
            if (Array.isArray(fresh?.reviews)) {
              setReviews(fresh.reviews);
            }
          })
          .catch(() => {});
      }, 250);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [isOpen, product?.id, product?.slug, subscribe]);

  if (!isOpen || !detail) return null;

  const sizeStocks = detail.size_stocks || [];
  const activeStockObj = sizeStocks.find((s) => s.size === selectedSize);
  const maxStock = activeStockObj ? Number(activeStockObj.quantity) : 0;
  const wishlisted = isWishlisted(detail.id);
  const priceNum = Number(detail.price || 0);
  const origPriceNum = detail.original_price ? Number(detail.original_price) : 0;

  const handleAddToCart = () => {
    if (!selectedSize || maxStock <= 0) {
      showToast('Please select an available UK size.', 'error');
      return;
    }
    addToCart(detail, selectedSize, quantity);
    onClose();
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewerName.trim() || !reviewComment.trim()) {
      showToast('Please enter your name and review comment.', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await productsApi.addReview(detail.slug || detail.id, {
        user_name: reviewerName.trim(),
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setReviews((prev) => [res.review, ...prev]);
      setDetail((prev) => ({
        ...prev,
        rating: res.rating,
        review_count: res.review_count,
      }));
      setReviewComment('');
      showToast('Review submitted! Thank you for your feedback.', 'success');
      if (onReviewAdded) onReviewAdded(detail.id, res);
    } catch (err) {
      showToast(err.message || 'Could not submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl border border-purple-100 overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-purple-100 bg-[#F6F5FA]">
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-500">
            <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-[#6D28D9] uppercase font-bold">
              {detail.category}
            </span>
            <span>·</span>
            <span className="uppercase">{detail.style}</span>
            <span>·</span>
            <span>SKU: {detail.sku}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-purple-100 text-gray-500 hover:text-[#160F29] transition"
            aria-label="Close product modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-7">
            {/* Left Image */}
            <div className="md:col-span-5">
              <div className="relative shoe-stage-light rounded-2xl p-6 flex items-center justify-center aspect-square border border-purple-100/80 overflow-hidden shadow-inner">
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-display font-black text-[110px] tracking-tighter text-[#6D28D9]/[0.05] select-none">
                  NT
                </span>
                <div
                  className="pointer-events-none absolute inset-6 rounded-full opacity-25 blur-2xl"
                  style={{
                    background: `radial-gradient(circle, ${detail.color_hex || '#7C3AED'} 0%, transparent 68%)`,
                  }}
                />
                <div className="pointer-events-none absolute w-56 h-56 rounded-full border border-purple-400/20" />
                <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 w-3/4 h-5 rounded-full bg-[#160F29]/22 blur-md" />
                {detail.badge && (
                  <span
                    className={`absolute top-3.5 left-3.5 z-10 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider shadow-sm ${
                      detail.badge === 'TOP RATED'
                        ? 'bg-[#F5B818] text-[#160F29]'
                        : detail.badge === 'LIMITED'
                        ? 'bg-[#160F29] text-[#FACC15]'
                        : 'bg-[#6D28D9] text-white'
                    }`}
                  >
                    {detail.badge}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => toggleWishlist(detail.id, detail.name)}
                  className="absolute top-3.5 right-3.5 z-10 w-9 h-9 rounded-full bg-white shadow-sm border border-purple-100 flex items-center justify-center hover:scale-105 transition"
                  aria-label="Toggle Wishlist"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      wishlisted ? 'fill-rose-500 text-rose-500' : 'text-gray-500'
                    }`}
                  />
                </button>
                <img
                  src={resolveMediaUrl(detail.image_url)}
                  alt={detail.name}
                  className="relative z-[1] w-full h-full object-contain drop-shadow-[0_18px_26px_rgba(22,15,41,0.24)] -rotate-6 hover:rotate-0 hover:scale-105 transition-transform duration-300"
                />
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-gray-500 px-1">
                <div className="flex items-center gap-2">
                  <span
                    className="w-4 h-4 rounded-full border border-gray-300 inline-block"
                    style={{ backgroundColor: detail.color_hex || '#160F29' }}
                  />
                  <span>Color: <strong className="text-[#160F29]">{detail.color_name}</strong></span>
                </div>
                <div className="flex items-center gap-1 text-emerald-700 font-semibold">
                  <PackageCheck className="w-3.5 h-3.5" />
                  <span>{detail.stock_status} ({detail.total_stock} left)</span>
                </div>
              </div>
            </div>

            {/* Right Info */}
            <div className="md:col-span-7 space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#6D28D9] mb-1">
                  {detail.brand || 'NT Footwear'}
                </p>
                <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#160F29] leading-tight">
                  {detail.name}
                </h2>
                <div className="flex items-center gap-2.5 mt-2">
                  <div className="flex items-center gap-0.5 text-[#F5B818]">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= Math.round(Number(detail.rating || 4.8))
                            ? 'fill-[#F5B818] text-[#F5B818]'
                            : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-sm font-bold text-[#160F29]">
                    {Number(detail.rating || 4.8).toFixed(1)}
                  </span>
                  <span className="text-xs text-gray-500">
                    ({detail.review_count || reviews.length} reviews)
                  </span>
                </div>
              </div>

              <div className="flex items-baseline gap-3">
                <span className="font-display font-extrabold text-2xl text-[#160F29]">
                  ₹{priceNum.toLocaleString('en-IN')}
                </span>
                {origPriceNum > priceNum && (
                  <>
                    <span className="text-sm text-gray-400 line-through">
                      ₹{origPriceNum.toLocaleString('en-IN')}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                      {detail.discount_percent}% OFF
                    </span>
                  </>
                )}
              </div>

              <p className="text-sm text-gray-600 leading-relaxed">{detail.description}</p>

              {/* Size Picker */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-wider text-[#160F29]">
                    Select UK Size
                  </span>
                  {activeStockObj && (
                    <span className="text-gray-500">
                      {maxStock > 0 ? `${maxStock} pairs available` : 'Out of stock'}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {sizeStocks.map((ss) => {
                    const out = Number(ss.quantity) <= 0;
                    const active = selectedSize === ss.size;
                    return (
                      <button
                        key={ss.size}
                        type="button"
                        disabled={out}
                        onClick={() => {
                          setSelectedSize(ss.size);
                          setQuantity(1);
                        }}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${
                          out
                            ? 'bg-gray-100 border-gray-200 text-gray-400 line-through cursor-not-allowed'
                            : active
                            ? 'bg-[#6D28D9] border-[#6D28D9] text-white shadow-sm'
                            : 'bg-white border-purple-200 text-[#160F29] hover:border-[#6D28D9]'
                        }`}
                      >
                        <span>{ss.size}</span>
                        {!out && (
                          <span
                            className={`text-[10px] font-medium ${
                              active ? 'text-purple-200' : 'text-gray-400'
                            }`}
                          >
                            ({ss.quantity})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity & Add to Cart */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <div className="inline-flex items-center border border-purple-200 rounded-full bg-[#F6F5FA] px-2 py-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-7 h-7 rounded-full hover:bg-white font-bold text-[#160F29]"
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-sm font-bold text-[#160F29]">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, maxStock), q + 1))}
                    className="w-7 h-7 rounded-full hover:bg-white font-bold text-[#160F29]"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={maxStock <= 0}
                  onClick={handleAddToCart}
                  className="flex-1 min-w-[180px] py-3 px-6 rounded-full bg-[#FACC15] hover:bg-[#F5B818] disabled:bg-gray-200 disabled:text-gray-500 text-[#160F29] font-bold text-sm shadow-sm transition inline-flex items-center justify-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{maxStock > 0 ? 'Add to Cart' : 'Out of Stock'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs text-gray-500">
                <span className="inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-emerald-600" /> Free shipping above ₹999
                </span>
                <span className="inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-emerald-600" /> 7-day easy size exchange
                </span>
              </div>
            </div>
          </div>

          {/* Reviews Section */}
          <div className="border-t border-purple-100 pt-6 grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-7 space-y-3">
              <h3 className="font-display font-bold text-lg text-[#160F29]">
                Customer Reviews ({reviews.length})
              </h3>
              {loadingDetail ? (
                <p className="text-sm text-gray-400">Loading reviews...</p>
              ) : reviews.length === 0 ? (
                <p className="text-sm text-gray-500 bg-[#F6F5FA] p-4 rounded-xl">
                  No reviews yet. Be the first to review this pair!
                </p>
              ) : (
                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-3.5 rounded-xl bg-[#F6F5FA] border border-purple-100/70 space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-[#160F29]">{rev.user_name}</span>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= rev.rating
                                  ? 'fill-[#F5B818] text-[#F5B818]'
                                  : 'text-gray-300'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-gray-600 leading-relaxed">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={handleReviewSubmit}
              className="md:col-span-5 bg-[#F6F5FA] p-4 rounded-2xl border border-purple-100 space-y-3"
            >
              <div className="flex items-center gap-2 font-display font-bold text-sm text-[#160F29]">
                <MessageSquarePlus className="w-4 h-4 text-[#6D28D9]" />
                <span>Write a Review</span>
              </div>
              <input
                type="text"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="Your Name"
                className="w-full px-3 py-2 rounded-xl border border-purple-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                required
              />
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-gray-600">Rating:</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setReviewRating(s)}
                      className="p-0.5"
                      aria-label={`Rate ${s} stars`}
                    >
                      <Star
                        className={`w-4 h-4 ${
                          s <= reviewRating
                            ? 'fill-[#F5B818] text-[#F5B818]'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share comfort, fit, or style thoughts..."
                className="w-full px-3 py-2 rounded-xl border border-purple-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                required
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-2 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white font-semibold text-xs transition disabled:opacity-60"
              >
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
