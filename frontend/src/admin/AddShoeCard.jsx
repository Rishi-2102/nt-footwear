import React, { useRef, useState } from 'react';
import { ArrowRight, Check, ImagePlus, UploadCloud, X } from 'lucide-react';
import { adminApi } from '../api/client';
import {
  BADGE_OPTIONS,
  CATEGORY_OPTIONS,
  COLOR_PALETTE,
  SIZE_PRESETS,
  STYLE_OPTIONS,
  buildProductFormData,
} from './adminUtils';

const INITIAL_FIELDS = {
  name: '',
  category: 'men',
  style: 'sneakers',
  price: '',
  original_price: '',
  sku: '',
  color_name: 'Purple',
  color_hex: '#6D28D9',
  available_colors: [{ name: 'Purple', hex: '#6D28D9' }],
  description: '',
  badge: 'NEW',
  is_new_arrival: true,
  is_best_seller: false,
};

const INITIAL_SIZES = {
  'UK 6': 12,
  'UK 7': 18,
  'UK 8': 24,
  'UK 9': 20,
  'UK 10': 15,
  'UK 11': 8,
};

export default function AddShoeCard({ onCreated, onNotify, cardRef, compact = false }) {
  const fileInputRef = useRef(null);
  const [fields, setFields] = useState(INITIAL_FIELDS);
  const [sizeMap, setSizeMap] = useState(INITIAL_SIZES);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleCategoryChange = (nextCategory) => {
    setFields((prev) => ({ ...prev, category: nextCategory }));
    const preset = SIZE_PRESETS[nextCategory] || SIZE_PRESETS.men;
    setSizeMap((prev) => {
      const next = {};
      preset.forEach((sz, idx) => {
        next[sz] = prev[sz] ?? [12, 18, 24, 20, 15, 8][idx] ?? 10;
      });
      return next;
    });
  };

  const handleFileSelect = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid PNG, JPG, or WEBP shoe image.');
      return;
    }
    setError('');
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setImagePreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSelectColor = (color) => {
    setFields((prev) => {
      const exists = prev.available_colors.some((c) => c.hex.toLowerCase() === color.hex.toLowerCase());
      const nextAvail = exists
        ? prev.available_colors
        : [...prev.available_colors, { name: color.name, hex: color.hex }];
      return {
        ...prev,
        color_name: color.name,
        color_hex: color.hex,
        available_colors: nextAvail,
      };
    });
  };

  const handleClear = () => {
    setFields(INITIAL_FIELDS);
    setSizeMap(INITIAL_SIZES);
    setImageFile(null);
    setImagePreview('');
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!fields.name.trim()) {
      setError('Shoe Name is required.');
      return;
    }
    if (!fields.sku.trim()) {
      setError('SKU / Code is required.');
      return;
    }
    if (!fields.price || Number(fields.price) <= 0) {
      setError('Enter a valid price in ₹.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = buildProductFormData(fields, imageFile, sizeMap);
      const created = await adminApi.createProduct(formData);
      onNotify?.(`Added "${created.name}" (${created.sku}) to inventory`, 'success');
      handleClear();
      onCreated?.(created);
    } catch (err) {
      setError(err.message || 'Failed to add shoe to inventory.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeSizeKeys = Object.keys(sizeMap);

  return (
    <section
      ref={cardRef}
      className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden border-t-4 border-t-[#6D28D9]"
    >
      <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold font-display text-slate-900">Add / Upload New Shoe</h2>
          <p className="text-xs text-slate-500">
            Upload product photo, assign SKU &amp; color, and configure live UK size stock.
          </p>
        </div>
        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-purple-50 text-[#6D28D9] border border-purple-200">
          Live Catalog Sync
        </span>
      </div>

      <form onSubmit={handleSubmit} className="p-6">
        {error && (
          <div className="mb-4 px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center justify-between">
            <span>{error}</span>
            <button type="button" onClick={() => setError('')} className="text-red-500 hover:text-red-700">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Column 1: Image Upload Dropzone */}
          <div className="lg:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-2">Shoe Image Upload</label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const droppedFile = e.dataTransfer.files?.[0];
                if (droppedFile) handleFileSelect(droppedFile);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`relative border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center text-center cursor-pointer transition min-h-[235px] ${
                dragging
                  ? 'border-[#6D28D9] bg-purple-50/70'
                  : 'border-slate-300 hover:border-[#6D28D9]/70 bg-slate-50/70'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files?.[0])}
              />
              {imagePreview ? (
                <div className="relative w-full flex flex-col items-center">
                  <img
                    src={imagePreview}
                    alt="Shoe preview"
                    className="h-36 w-full object-contain rounded-lg mb-2"
                  />
                  <span className="text-[11px] font-medium text-slate-600 truncate max-w-full">
                    {imageFile?.name}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setImageFile(null);
                      setImagePreview('');
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] text-red-600 hover:underline font-semibold"
                  >
                    <X className="w-3 h-3" /> Remove photo
                  </button>
                </div>
              ) : (
                <>
                  <div className="w-11 h-11 rounded-full bg-purple-100/80 text-[#6D28D9] flex items-center justify-center mb-3">
                    {dragging ? <UploadCloud className="w-5 h-5" /> : <ImagePlus className="w-5 h-5" />}
                  </div>
                  <p className="text-xs font-semibold text-slate-700">Drag &amp; drop shoe photo</p>
                  <span className="mt-2 inline-flex items-center px-3 py-1 rounded-md border border-slate-300 bg-white text-xs font-semibold text-slate-700 shadow-sm">
                    or Browse
                  </span>
                  <p className="mt-3 text-[10px] leading-tight text-slate-400">
                    Supports PNG, JPG
                    <br />
                    (Transparent PNG preferred)
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Column 2: Core Shoe Details */}
          <div className="lg:col-span-4 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Shoe Name</label>
              <input
                type="text"
                value={fields.name}
                onChange={(e) => setFields((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="NT Air Pulse 'Vortex' Purple"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={fields.category}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Style</label>
                <select
                  value={fields.style}
                  onChange={(e) => setFields((prev) => ({ ...prev, style: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                >
                  {STYLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Price (₹)</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={fields.price}
                  onChange={(e) => setFields((prev) => ({ ...prev, price: e.target.value }))}
                  placeholder="2999"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">SKU / Code</label>
                <input
                  type="text"
                  value={fields.sku}
                  onChange={(e) => setFields((prev) => ({ ...prev, sku: e.target.value.toUpperCase() }))}
                  placeholder="NT-M-AP-004"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                />
              </div>
            </div>

            {!compact && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">MRP / Original (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={fields.original_price}
                    onChange={(e) => setFields((prev) => ({ ...prev, original_price: e.target.value }))}
                    placeholder="3999 (optional)"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Merchandise Badge</label>
                  <select
                    value={fields.badge}
                    onChange={(e) => setFields((prev) => ({ ...prev, badge: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  >
                    {BADGE_OPTIONS.map((b) => (
                      <option key={b.value || 'none'} value={b.value}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Column 3: Color Swatches & UK Size Quantities */}
          <div className="lg:col-span-3 space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-slate-700">Color Options</label>
                <span className="text-[11px] font-medium text-slate-500">{fields.color_name}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {COLOR_PALETTE.slice(0, 6).map((c) => {
                  const selected = fields.color_hex.toLowerCase() === c.hex.toLowerCase();
                  const isLight = c.hex.toUpperCase() === '#F8FAFC' || c.hex.toUpperCase() === '#FACC15';
                  return (
                    <button
                      key={c.name}
                      type="button"
                      title={c.name}
                      onClick={() => handleSelectColor(c)}
                      className={`w-7 h-7 rounded-full flex items-center justify-center transition ${
                        selected ? 'ring-2 ring-offset-2 ring-[#6D28D9] scale-105' : 'border border-slate-300 hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    >
                      {selected && (
                        <Check className={`w-3.5 h-3.5 ${isLight ? 'text-slate-900' : 'text-white'}`} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                UK Size Quantity (Stock Input)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {activeSizeKeys.map((sz) => (
                  <div key={sz}>
                    <span className="block text-[11px] font-semibold text-slate-600 mb-0.5">{sz}</span>
                    <input
                      type="number"
                      min="0"
                      value={sizeMap[sz]}
                      onChange={(e) =>
                        setSizeMap((prev) => ({
                          ...prev,
                          [sz]: e.target.value,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm text-slate-900 text-center focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4 pt-1">
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fields.is_new_arrival}
                  onChange={(e) => setFields((prev) => ({ ...prev, is_new_arrival: e.target.checked }))}
                  className="rounded border-slate-300 text-[#6D28D9] focus:ring-[#6D28D9]"
                />
                New Arrival
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fields.is_best_seller}
                  onChange={(e) => setFields((prev) => ({ ...prev, is_best_seller: e.target.checked }))}
                  className="rounded border-slate-300 text-[#6D28D9] focus:ring-[#6D28D9]"
                />
                Best Seller
              </label>
            </div>
          </div>

          {/* Column 4: Save & Clear Actions */}
          <div className="lg:col-span-2 flex flex-col gap-2.5 pt-1 lg:pt-5">
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-[#FACC15] hover:bg-[#eab308] text-[#11101D] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm transition disabled:opacity-60"
            >
              <span>{submitting ? 'Saving...' : 'Save & Add to Inventory'}</span>
              {!submitting && <ArrowRight className="w-4 h-4 shrink-0" />}
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-semibold text-xs sm:text-sm transition"
            >
              Cancel / Clear
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
