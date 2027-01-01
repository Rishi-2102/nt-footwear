import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Star } from 'lucide-react';

const DEFAULT_CATEGORIES = [
  { value: 'men', label: 'Men' },
  { value: 'women', label: 'Women' },
  { value: 'kids', label: 'Kids' },
  { value: 'unisex', label: 'Unisex' },
];

const DEFAULT_STYLES = [
  { value: 'sneakers', label: 'Sneakers' },
  { value: 'running', label: 'Running' },
  { value: 'casual', label: 'Casual' },
  { value: 'formal', label: 'Formal' },
  { value: 'training', label: 'Training & Gym' },
  { value: 'loafers', label: 'Loafers' },
  { value: 'boots', label: 'Boots' },
  { value: 'flats', label: 'Flats & Sandals' },
  { value: 'school', label: 'School Shoes' },
];

const ADULT_SIZES = ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'];
const WOMEN_KIDS_SIZES = [
  'UK 2',
  'UK 3',
  'UK 4',
  'UK 5',
  'UK 6',
  'UK 7',
  'UK 8',
  '11C',
  '12C',
  '1Y',
  '2Y',
  '3Y',
];

const COLOR_SWATCHES = [
  { value: 'Black', hex: '#111827' },
  { value: 'White', hex: '#FFFFFF' },
  { value: 'Purple', hex: '#7C3AED' },
  { value: 'Yellow', hex: '#FACC15' },
  { value: 'Blue', hex: '#2563EB' },
  { value: 'Red', hex: '#DC2626' },
  { value: 'Pink', hex: '#F472B6' },
  { value: 'Brown', hex: '#92400E' },
  { value: 'Navy', hex: '#1E3A8A' },
  { value: 'Green', hex: '#16A34A' },
];

function FilterSection({ title, defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-purple-100/80 py-3.5 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between text-left text-sm font-bold text-[#160F29] mb-2"
      >
        <span>{title}</span>
        {open ? (
          <ChevronUp className="w-4 h-4 text-gray-400" />
        ) : (
          <ChevronDown className="w-4 h-4 text-gray-400" />
        )}
      </button>
      {open && <div className="space-y-2 pt-1">{children}</div>}
    </div>
  );
}

export default function FilterSidebar({
  filters,
  onChange,
  onClearAll,
  sections = ['category', 'size', 'price', 'color', 'style'],
  categoryOptions = DEFAULT_CATEGORIES,
  styleOptions = DEFAULT_STYLES,
  sizePreset = 'adult',
  priceMin = 799,
  priceMax = 8999,
}) {
  const toggleArrayValue = (key, val) => {
    const current = Array.isArray(filters[key]) ? filters[key] : [];
    const next = current.includes(val)
      ? current.filter((item) => item !== val)
      : [...current, val];
    onChange({ ...filters, [key]: next });
  };

  const setSingleValue = (key, val) => {
    onChange({ ...filters, [key]: filters[key] === val ? '' : val });
  };

  const sizes = sizePreset === 'women_kids' ? WOMEN_KIDS_SIZES : ADULT_SIZES;

  return (
    <aside className="bg-white rounded-2xl border border-purple-100/80 shadow-card p-4 sm:p-5 h-fit">
      <div className="flex items-center justify-between pb-3 border-b border-purple-100">
        <h2 className="font-display font-bold text-base text-[#160F29]">Filters</h2>
        <button
          type="button"
          onClick={onClearAll}
          className="text-xs font-bold text-[#6D28D9] hover:text-[#5B21B6] transition"
        >
          Clear All
        </button>
      </div>

      {sections.includes('arrival_days') && (
        <FilterSection title="Arrival Date">
          {[
            { value: '7', label: 'Added This Week' },
            { value: '15', label: 'Last 15 Days' },
            { value: '30', label: 'Last 30 Days' },
          ].map((opt) => (
            <label key={opt.value} className="flex items-center gap-2.5 text-xs text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.arrival_days === opt.value}
                onChange={() => setSingleValue('arrival_days', opt.value)}
                className="rounded border-purple-300 text-[#6D28D9] focus:ring-[#6D28D9]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </FilterSection>
      )}

      {sections.includes('min_rating') && (
        <FilterSection title="Customer Rating">
          {[
            { value: '4.8', label: '4.8 ★ & Above' },
            { value: '4.5', label: '4.5 ★ & Above' },
            { value: '4.0', label: '4.0 ★ & Above' },
          ].map((opt) => (
            <label key={opt.value} className="flex items-center gap-2.5 text-xs text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.min_rating === opt.value}
                onChange={() => setSingleValue('min_rating', opt.value)}
                className="rounded border-purple-300 text-[#6D28D9] focus:ring-[#6D28D9]"
              />
              <span className="inline-flex items-center gap-1">
                {opt.label.split('★')[0]}
                <Star className="w-3.5 h-3.5 fill-[#F5B818] text-[#F5B818]" />
                {opt.label.split('★')[1]}
              </span>
            </label>
          ))}
        </FilterSection>
      )}

      {sections.includes('collection') && (
        <FilterSection title="Collection">
          {[
            { value: 'women', label: "Women's Collection" },
            { value: 'kids', label: "Kids' Collection" },
          ].map((opt) => {
            const active = (filters.category || []).includes(opt.value);
            return (
              <label key={opt.value} className="flex items-center gap-2.5 text-xs text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => toggleArrayValue('category', opt.value)}
                  className="rounded border-purple-300 text-[#6D28D9] focus:ring-[#6D28D9]"
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </FilterSection>
      )}

      {sections.includes('category') && (
        <FilterSection title="Category">
          {categoryOptions.map((opt) => {
            const active = (filters.category || []).includes(opt.value);
            return (
              <label key={opt.value} className="flex items-center gap-2.5 text-xs text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => toggleArrayValue('category', opt.value)}
                  className="rounded border-purple-300 text-[#6D28D9] focus:ring-[#6D28D9]"
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </FilterSection>
      )}

      {sections.includes('style') && (
        <FilterSection title="Style">
          {styleOptions.map((opt) => {
            const active = (filters.style || []).includes(opt.value);
            return (
              <label key={opt.value} className="flex items-center gap-2.5 text-xs text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => toggleArrayValue('style', opt.value)}
                  className="rounded border-purple-300 text-[#6D28D9] focus:ring-[#6D28D9]"
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </FilterSection>
      )}

      {sections.includes('age_group') && (
        <FilterSection title="Age Group (Kids)">
          {[
            { value: 'toddler', label: 'Toddler (2–5 yrs)' },
            { value: 'little_kids', label: 'Little Kids (5–8 yrs)' },
            { value: 'big_kids', label: 'Big Kids (8–14 yrs)' },
          ].map((opt) => {
            const active = (filters.age_group || []).includes(opt.value);
            return (
              <label key={opt.value} className="flex items-center gap-2.5 text-xs text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => toggleArrayValue('age_group', opt.value)}
                  className="rounded border-purple-300 text-[#6D28D9] focus:ring-[#6D28D9]"
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </FilterSection>
      )}

      {sections.includes('size') && (
        <FilterSection title="Size">
          <div className="flex flex-wrap gap-1.5">
            {sizes.map((size) => {
              const active = (filters.size || []).includes(size);
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => toggleArrayValue('size', size)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${
                    active
                      ? 'bg-[#6D28D9] border-[#6D28D9] text-white shadow-sm'
                      : 'bg-white border-gray-200 text-gray-700 hover:border-[#6D28D9]'
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </FilterSection>
      )}

      {sections.includes('price') && (
        <FilterSection title="Price Range">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-gray-600">
              <span>₹{Number(priceMin).toLocaleString('en-IN')}</span>
              <span className="text-[#6D28D9]">
                Up to ₹{Number(filters.max_price || priceMax).toLocaleString('en-IN')}
              </span>
            </div>
            <input
              type="range"
              min={priceMin}
              max={priceMax}
              step={100}
              value={filters.max_price || priceMax}
              onChange={(e) => onChange({ ...filters, max_price: Number(e.target.value) })}
              className="w-full h-1.5 rounded-full bg-purple-200 accent-[#6D28D9] cursor-pointer"
            />
          </div>
        </FilterSection>
      )}

      {sections.includes('color') && (
        <FilterSection title="Color">
          <div className="flex flex-wrap gap-2">
            {COLOR_SWATCHES.map((c) => {
              const active = (filters.color || []).includes(c.value);
              return (
                <button
                  key={c.value}
                  type="button"
                  title={c.value}
                  onClick={() => toggleArrayValue('color', c.value)}
                  className={`w-6 h-6 rounded-full border transition flex items-center justify-center ${
                    active
                      ? 'ring-2 ring-[#6D28D9] ring-offset-2 border-gray-400 scale-110'
                      : 'border-gray-300 hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.hex }}
                  aria-label={`Color ${c.value}`}
                />
              );
            })}
          </div>
        </FilterSection>
      )}

      {sections.includes('min_discount') && (
        <FilterSection title="Discount">
          {[
            { value: '20', label: '20% & Above' },
            { value: '30', label: '30% & Above' },
            { value: '50', label: '50% & Above' },
          ].map((opt) => (
            <label key={opt.value} className="flex items-center gap-2.5 text-xs text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.min_discount === opt.value}
                onChange={() => setSingleValue('min_discount', opt.value)}
                className="rounded border-purple-300 text-[#6D28D9] focus:ring-[#6D28D9]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </FilterSection>
      )}

      {sections.includes('tags') && (
        <FilterSection title="Tags / Badge">
          {[
            { key: 'badge', value: 'NEW', label: 'New Drop' },
            { key: 'badge', value: 'LIMITED', label: 'Limited Edition' },
            { key: 'collection', value: 'sustainable', label: 'Sustainable Materials' },
          ].map((opt) => {
            const active =
              opt.key === 'badge'
                ? (filters.badge || []).includes(opt.value)
                : filters.collection === opt.value;
            return (
              <label key={opt.label} className="flex items-center gap-2.5 text-xs text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => {
                    if (opt.key === 'badge') {
                      toggleArrayValue('badge', opt.value);
                    } else {
                      setSingleValue('collection', opt.value);
                    }
                  }}
                  className="rounded border-purple-300 text-[#6D28D9] focus:ring-[#6D28D9]"
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </FilterSection>
      )}
    </aside>
  );
}
