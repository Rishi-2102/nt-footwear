import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { cartApi, wishlistApi } from '../api/client';
import { useAuth } from './AuthContext';
import { useRealtime } from './RealtimeContext';

const CART_STORAGE_KEY = 'nt_cart';
const WISHLIST_STORAGE_KEY = 'nt_wishlist_ids';

const CartContext = createContext(null);

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function pickDefaultSize(product) {
  const stocks = product?.size_stocks || [];
  const inStock = stocks.find((s) => Number(s.quantity) > 0);
  if (inStock) return inStock.size;
  if (stocks.length > 0) return stocks[0].size;
  return 'UK 8';
}

function serializeCartItems(items) {
  return (items || [])
    .filter((entry) => entry?.product?.id)
    .map((entry) => ({
      product_id: entry.product.id,
      size: entry.size,
      quantity: entry.quantity,
    }));
}

export function CartProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const { subscribe } = useRealtime();

  const [items, setItems] = useState(() => readStorage(CART_STORAGE_KEY, []));
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [wishlistIds, setWishlistIds] = useState(() => readStorage(WISHLIST_STORAGE_KEY, []));
  const [toasts, setToasts] = useState([]);

  const itemsRef = useRef(items);
  itemsRef.current = items;
  const syncedUserIdRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  useEffect(() => {
    if (!isAuthenticated) {
      try {
        localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
      } catch {
        // ignore
      }
    }
  }, [wishlistIds, isAuthenticated]);

  // Sync wishlist + merge cart with backend on login
  useEffect(() => {
    let active = true;
    if (isAuthenticated && user?.id) {
      wishlistApi
        .list()
        .then((rows) => {
          if (!active) return;
          const ids = (rows || []).map((row) => row.product?.id).filter(Boolean);
          setWishlistIds(ids);
        })
        .catch(() => {});

      if (syncedUserIdRef.current !== user.id) {
        syncedUserIdRef.current = user.id;
        const localPayload = serializeCartItems(itemsRef.current);
        cartApi
          .sync(localPayload, 'merge')
          .then((res) => {
            if (!active || !Array.isArray(res?.items)) return;
            setItems(
              res.items.map((row) => ({
                product: row.product,
                size: row.size,
                quantity: row.quantity,
              }))
            );
          })
          .catch(() => {});
      }
    } else {
      syncedUserIdRef.current = null;
    }
    return () => {
      active = false;
    };
  }, [isAuthenticated, user?.id]);

  const syncAuthenticatedCart = useCallback(
    (nextItems) => {
      if (!isAuthenticated) return;
      const payload = serializeCartItems(nextItems);
      cartApi.sync(payload, 'replace').catch(() => {});
    },
    [isAuthenticated]
  );

  // Refresh cart item stock/prices when SSE broadcasts product or stock updates
  useEffect(() => {
    let timer = null;
    const unsubscribe = subscribe(['stock.updated', 'product.changed'], () => {
      if (itemsRef.current.length === 0) return;
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          const res = await cartApi.validate(serializeCartItems(itemsRef.current));
          if (!Array.isArray(res?.items)) return;
          setItems((prev) =>
            prev.map((entry) => {
              const match = res.items.find(
                (r) =>
                  (r.product_id === entry.product?.id || r.product?.id === entry.product?.id) &&
                  r.size === entry.size
              );
              if (!match?.product) return entry;
              return { ...entry, product: match.product };
            })
          );
        } catch {
          // ignore transient validation failure
        }
      }, 350);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [subscribe]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const addToCart = useCallback(
    (product, size, quantity = 1) => {
      if (!product) return;
      const chosenSize = size || pickDefaultSize(product);
      const stockEntry = (product.size_stocks || []).find((s) => s.size === chosenSize);
      const maxStock = stockEntry ? Number(stockEntry.quantity) : 99;

      if (maxStock <= 0) {
        showToast(`${product.name} (${chosenSize}) is currently out of stock.`, 'error');
        return;
      }

      setItems((prev) => {
        const idx = prev.findIndex(
          (entry) => entry.product.id === product.id && entry.size === chosenSize
        );
        let next;
        if (idx >= 0) {
          const nextQty = Math.min(maxStock, prev[idx].quantity + quantity);
          next = [...prev];
          next[idx] = { ...next[idx], product, quantity: nextQty };
        } else {
          next = [...prev, { product, size: chosenSize, quantity: Math.min(maxStock, quantity) }];
        }
        syncAuthenticatedCart(next);
        return next;
      });

      showToast(`Added ${product.name} (${chosenSize}) to cart`, 'success');
    },
    [showToast, syncAuthenticatedCart]
  );

  const updateQuantity = useCallback(
    (productId, size, quantity) => {
      setItems((prev) => {
        const next =
          quantity <= 0
            ? prev.filter((item) => !(item.product.id === productId && item.size === size))
            : prev.map((item) => {
                if (item.product.id === productId && item.size === size) {
                  const stockEntry = (item.product.size_stocks || []).find((s) => s.size === size);
                  const maxStock = stockEntry ? Number(stockEntry.quantity) : 99;
                  return { ...item, quantity: Math.min(Math.max(1, quantity), maxStock || 99) };
                }
                return item;
              });
        syncAuthenticatedCart(next);
        return next;
      });
    },
    [syncAuthenticatedCart]
  );

  const removeFromCart = useCallback(
    (productId, size) => {
      setItems((prev) => {
        const next = prev.filter((item) => !(item.product.id === productId && item.size === size));
        syncAuthenticatedCart(next);
        return next;
      });
      showToast('Removed item from cart', 'info');
    },
    [showToast, syncAuthenticatedCart]
  );

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedCoupon(null);
    if (isAuthenticated) {
      cartApi.clear().catch(() => {});
    }
  }, [isAuthenticated]);

  const validateCartStock = useCallback(async () => {
    const payload = serializeCartItems(itemsRef.current);
    if (payload.length === 0) {
      return { valid: false, errors: ['Your cart is empty.'], items: [] };
    }
    const res = await cartApi.validate(payload);
    if (Array.isArray(res?.items)) {
      setItems((prev) =>
        prev.map((entry) => {
          const match = res.items.find(
            (r) =>
              (r.product_id === entry.product?.id || r.product?.id === entry.product?.id) &&
              r.size === entry.size
          );
          if (!match?.product) return entry;
          return { ...entry, product: match.product };
        })
      );
    }
    return res;
  }, []);

  const toggleWishlist = useCallback(
    async (productId, productName = 'item') => {
      if (isAuthenticated) {
        try {
          const res = await wishlistApi.toggle(productId);
          setWishlistIds(res.wishlist_ids || []);
          showToast(
            res.wishlisted
              ? `Saved ${productName} to wishlist`
              : `Removed ${productName} from wishlist`,
            res.wishlisted ? 'success' : 'info'
          );
          return res.wishlisted;
        } catch (err) {
          showToast(err.message || 'Could not update wishlist', 'error');
          return false;
        }
      } else {
        let added = false;
        setWishlistIds((prev) => {
          const exists = prev.includes(productId);
          added = !exists;
          return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        });
        showToast(
          added ? `Saved ${productName} to wishlist` : `Removed ${productName} from wishlist`,
          added ? 'success' : 'info'
        );
        return added;
      }
    },
    [isAuthenticated, showToast]
  );

  const isWishlisted = useCallback(
    (productId) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + Number(item.product?.price || 0) * Number(item.quantity || 1),
        0
      ),
    [items]
  );

  const shippingFee = useMemo(() => {
    if (subtotal === 0) return 0;
    return subtotal >= 999 ? 0 : 99;
  }, [subtotal]);

  const discountAmount = useMemo(() => {
    if (!appliedCoupon || subtotal === 0) return 0;
    const raw = Number(appliedCoupon.discount_amount || 0);
    return Math.min(subtotal, Math.max(0, raw));
  }, [appliedCoupon, subtotal]);

  const total = useMemo(
    () => Math.max(0, subtotal + shippingFee - discountAmount),
    [subtotal, shippingFee, discountAmount]
  );

  const value = {
    items,
    itemCount,
    subtotal,
    shippingFee,
    discountAmount,
    total,
    appliedCoupon,
    setAppliedCoupon,
    removeCoupon: () => setAppliedCoupon(null),
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    validateCartStock,
    wishlistIds,
    toggleWishlist,
    isWishlisted,
    showToast,
    toasts,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
      {/* Toast Notification Stack */}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((toast) => {
          const isErr = toast.type === 'error';
          const isInfo = toast.type === 'info';
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all ${
                isErr
                  ? 'bg-red-950/95 border-red-700 text-red-50'
                  : isInfo
                  ? 'bg-[#160F29]/95 border-purple-700 text-purple-50'
                  : 'bg-[#160F29]/95 border-[#FACC15]/70 text-white'
              }`}
            >
              {isErr ? (
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              ) : isInfo ? (
                <Info className="w-4 h-4 text-purple-300 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#FACC15] shrink-0" />
              )}
              <span className="flex-1 leading-snug">{toast.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-gray-400 hover:text-white transition-colors"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}
