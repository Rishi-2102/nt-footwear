import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, PackagePlus, Pencil, Trash2, Upload, X } from 'lucide-react';
import { adminApi, resolveMediaUrl } from '../api/client';
import {
  BADGE_OPTIONS,
  CATEGORY_OPTIONS,
  COLOR_PALETTE,
  DEFAULT_UK_SIZES,
  STYLE_OPTIONS,
  buildProductFormData,
} from './adminUtils';

export function EditShoeModal({ product, onClose, onSaved, onNotify }) {
  const [fields, setFields] = useState({
    name: product.name || '',
    sku: product.sku || '',
    category: product.category || 'men',
    style: product.style || 'sneakers',
    price: product.price || '',
    original_price: product.original_price || '',
    color_name: product.color_name || 'Purple',
    color_hex: product.color_hex || '#6D28D9',
    available_colors: product.available_colors || [],
    description: product.description || '',
    badge: product.badge || '',
    is_new_arrival: Boolean(product.is_new_arrival),
    is_best_seller: Boolean(product.is_best_seller),
  });

  const [sizeMap, setSizeMap] = useState(() => {
    const map = {};
    if (product.size_stocks?.length) {
      product.size_stocks.forEach((s) => {
        map[s.size] = s.quantity;
      });
    } else {
      DEFAULT_UK_SIZES.forEach((sz) => {
        map[sz] = 0;
      });
    }
    return map;
  });

  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState(resolveMediaUrl(product.image_url));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleFile = (file) => {
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const formData = buildProductFormData(fields, imageFile, sizeMap);
      const updated = await adminApi.updateProduct(product.id, formData);
      onNotify?.(`Updated "${updated.name}"`, 'success');
      onSaved?.(updated);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-slate-200">
        <div className="px-6 py-4 bg-[#161426] text-white flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2.5">
            <Pencil className="w-4 h-4 text-[#FACC15]" />
            <h3 className="font-bold font-display text-base">Edit Shoe — {product.sku}</h3>
          </div>
          <button type="button" onClick={onClose} className="text-slate-300 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>
          )}

          <div className="flex flex-col sm:flex-row gap-5 items-start">
            <div className="w-full sm:w-36 shrink-0">
              <div className="w-full h-32 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden mb-2">
                {preview ? (
                  <img src={preview} alt={fields.name} className="w-full h-full object-contain p-2" />
                ) : (
                  <span className="text-xs text-slate-400">No Image</span>
                )}
              </div>
              <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Replace Photo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFile(e.target.files?.[0])}
                />
              </label>
            </div>

            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3.5 w-full">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Shoe Name</label>
                <input
                  type="text"
                  required
                  value={fields.name}
                  onChange={(e) => setFields((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-[#6D28D9] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">SKU</label>
                <input
                  type="text"
                  required
                  value={fields.sku}
                  onChange={(e) => setFields((p) => ({ ...p, sku: e.target.value.toUpperCase() }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono focus:ring-2 focus:ring-[#6D28D9] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Price (₹)</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={fields.price}
                  onChange={(e) => setFields((p) => ({ ...p, price: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-[#6D28D9] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={fields.category}
                  onChange={(e) => setFields((p) => ({ ...p, category: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-[#6D28D9] focus:outline-none"
                >
                  {CATEGORY_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Style</label>
                <select
                  value={fields.style}
                  onChange={(e) => setFields((p) => ({ ...p, style: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-[#6D28D9] focus:outline-none"
                >
                  {STYLE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Primary Color ({fields.color_name})
              </label>
              <div className="flex flex-wrap gap-2">
                {COLOR_PALETTE.map((c) => {
                  const selected = fields.color_hex.toLowerCase() === c.hex.toLowerCase();
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() =>
                        setFields((p) => ({
                          ...p,
                          color_name: c.name,
                          color_hex: c.hex,
                        }))
                      }
                      className={`w-7 h-7 rounded-full flex items-center justify-center ${
                        selected ? 'ring-2 ring-offset-2 ring-[#6D28D9]' : 'border border-slate-300'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                    >
                      {selected && (
                        <Check className={`w-3.5 h-3.5 ${c.name === 'White' || c.name === 'Yellow' ? 'text-slate-900' : 'text-white'}`} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Badge &amp; Flags</label>
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={fields.badge}
                  onChange={(e) => setFields((p) => ({ ...p, badge: e.target.value }))}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  {BADGE_OPTIONS.map((b) => (
                    <option key={b.value || 'none'} value={b.value}>
                      {b.label}
                    </option>
                  ))}
                </select>
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={fields.is_new_arrival}
                    onChange={(e) => setFields((p) => ({ ...p, is_new_arrival: e.target.checked }))}
                  />
                  New Arrival
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={fields.is_best_seller}
                    onChange={(e) => setFields((p) => ({ ...p, is_best_seller: e.target.checked }))}
                  />
                  Best Seller
                </label>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Size Stock Breakdown</label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {Object.keys(sizeMap).map((sz) => (
                <div key={sz} className="bg-slate-50 p-2 rounded-lg border border-slate-200">
                  <span className="block text-[11px] font-semibold text-slate-600 mb-1">{sz}</span>
                  <input
                    type="number"
                    min="0"
                    value={sizeMap[sz]}
                    onChange={(e) => setSizeMap((prev) => ({ ...prev, [sz]: e.target.value }))}
                    className="w-full px-2 py-1 rounded border border-slate-300 text-xs text-center bg-white"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#eab308] text-[#11101D] text-xs font-bold shadow-sm disabled:opacity-60"
            >
              {saving ? 'Saving Changes...' : 'Save Product Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function QuickRestockModal({ product, products = [], onClose, onRestocked, onNotify }) {
  const [selectedId, setSelectedId] = useState(product?.id || products[0]?.id || '');
  const activeProduct = product || products.find((p) => String(p.id) === String(selectedId));
  const [mode, setMode] = useState('add');
  const [addAllQty, setAddAllQty] = useState('');
  const [sizeQty, setSizeQty] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!activeProduct) return;
    const next = {};
    const stocks = activeProduct.size_stocks?.length
      ? activeProduct.size_stocks
      : DEFAULT_UK_SIZES.map((s) => ({ size: s, quantity: 0 }));
    stocks.forEach((s) => {
      next[s.size] = mode === 'set' ? s.quantity : 0;
    });
    setSizeQty(next);
  }, [activeProduct?.id, mode]);

  const handleApplyAll = () => {
    const val = Math.max(0, parseInt(addAllQty || '0', 10) || 0);
    setSizeQty((prev) => {
      const next = {};
      Object.keys(prev).forEach((k) => {
        next[k] = val;
      });
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeProduct) return;
    setError('');
    setSaving(true);
    try {
      const payload = {
        mode,
        size_stocks: Object.entries(sizeQty).map(([size, quantity]) => ({
          size,
          quantity: Math.max(0, parseInt(quantity || 0, 10) || 0),
        })),
      };
      const updated = await adminApi.restockProduct(activeProduct.id, payload);
      onNotify?.(`Restocked "${updated.name}" (Total: ${updated.total_stock})`, 'success');
      onRestocked?.(updated);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to restock product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200">
        <div className="px-6 py-4 bg-[#161426] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <PackagePlus className="w-4 h-4 text-[#FACC15]" />
            <h3 className="font-bold font-display text-base">Quick Restock Inventory</h3>
          </div>
          <button type="button" onClick={onClose} className="text-slate-300 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>
          )}

          {!product && products.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select Shoe / SKU</label>
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku}) — Stock: {p.total_stock}
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeProduct && (
            <>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <img
                  src={resolveMediaUrl(activeProduct.image_url)}
                  alt={activeProduct.name}
                  className="w-12 h-10 object-contain rounded bg-white border border-slate-200"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 truncate">{activeProduct.name}</p>
                  <p className="text-xs text-slate-500">
                    SKU: {activeProduct.sku} • Current Total: <strong className="text-slate-800">{activeProduct.total_stock}</strong>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-100">
                  <button
                    type="button"
                    onClick={() => setMode('add')}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition ${
                      mode === 'add' ? 'bg-[#6D28D9] text-white shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    + Add Units
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('set')}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition ${
                      mode === 'set' ? 'bg-[#6D28D9] text-white shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    Set Exact Qty
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="0"
                    placeholder="Qty"
                    value={addAllQty}
                    onChange={(e) => setAddAllQty(e.target.value)}
                    className="w-16 px-2 py-1 rounded-lg border border-slate-300 text-xs text-center"
                  />
                  <button
                    type="button"
                    onClick={handleApplyAll}
                    className="px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-xs font-semibold text-slate-800"
                  >
                    Apply All
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {Object.keys(sizeQty).map((sz) => {
                  const currentStock =
                    activeProduct.size_stocks?.find((s) => s.size === sz)?.quantity ?? 0;
                  return (
                    <div key={sz} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70">
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="font-bold text-slate-700">{sz}</span>
                        <span className="text-slate-400">Now: {currentStock}</span>
                      </div>
                      <input
                        type="number"
                        min="0"
                        value={sizeQty[sz]}
                        onChange={(e) => setSizeQty((prev) => ({ ...prev, [sz]: e.target.value }))}
                        className="w-full px-2 py-1 rounded-lg border border-slate-300 text-sm text-center bg-white"
                      />
                    </div>
                  );
                })}
              </div>
            </>
          )}

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !activeProduct}
              className="px-5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#eab308] text-[#11101D] text-xs font-bold disabled:opacity-60"
            >
              {saving ? 'Updating...' : mode === 'add' ? '+ Add Stock' : 'Save Stock'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DeleteConfirmModal({ product, onClose, onDeleted, onNotify }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    setDeleting(true);
    setError('');
    try {
      await adminApi.deleteProduct(product.id);
      onNotify?.(`Deleted "${product.name}" (${product.sku})`, 'success');
      onDeleted?.(product.id);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to delete product.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 border border-slate-200">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold font-display text-slate-900">Delete Product?</h3>
            <p className="text-xs text-slate-600 mt-1">
              Are you sure you want to permanently remove <strong>{product.name}</strong> (SKU:{' '}
              <span className="font-mono">{product.sku}</span>) from the catalog and inventory?
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>
        )}

        <div className="flex justify-end gap-2.5 mt-5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleConfirm}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {deleting ? 'Deleting...' : 'Delete Shoe'}
          </button>
        </div>
      </div>
    </div>
  );
}
