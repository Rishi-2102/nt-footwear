export function formatINR(value) {
  const num = Number(value || 0);
  if (Number.isNaN(num)) return '₹0';
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(num))}`;
}

export const CATEGORY_OPTIONS = [
  { value: 'men', label: 'Men' },
  { value: 'women', label: 'Women' },
  { value: 'kids', label: 'Kids' },
  { value: 'unisex', label: 'Unisex' },
];

export const STYLE_OPTIONS = [
  { value: 'sneakers', label: 'Sneakers' },
  { value: 'running', label: 'Running' },
  { value: 'training', label: 'Training' },
  { value: 'casual', label: 'Casual' },
  { value: 'formal', label: 'Formal' },
  { value: 'loafers', label: 'Loafers' },
  { value: 'boots', label: 'Boots' },
  { value: 'flats', label: 'Flats' },
  { value: 'school', label: 'School' },
];

export const BADGE_OPTIONS = [
  { value: '', label: 'None' },
  { value: 'NEW', label: 'NEW' },
  { value: 'BEST SELLER', label: 'BEST SELLER' },
  { value: 'TOP RATED', label: 'TOP RATED' },
  { value: 'LIMITED', label: 'LIMITED' },
];

export const COLOR_PALETTE = [
  { name: 'Purple', hex: '#6D28D9' },
  { name: 'Black', hex: '#111827' },
  { name: 'White', hex: '#F8FAFC' },
  { name: 'Yellow', hex: '#FACC15' },
  { name: 'Red', hex: '#EF4444' },
  { name: 'Pink', hex: '#F472B6' },
  { name: 'Royal Blue', hex: '#2563EB' },
  { name: 'Emerald', hex: '#10B981' },
];

export const DEFAULT_UK_SIZES = ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'];

export const SIZE_PRESETS = {
  men: ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'],
  unisex: ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'],
  women: ['UK 4', 'UK 5', 'UK 6', 'UK 7', 'UK 8', 'UK 9'],
  kids: ['11C', '12C', '1Y', '2Y', '3Y', 'UK 5'],
};

export function formatCategoryDisplay(product) {
  if (!product) return '—';
  const catMap = {
    men: "Men's",
    women: "Women's",
    kids: "Kids'",
    unisex: 'Unisex',
  };
  const styleMap = {
    sneakers: 'Sneakers',
    running: 'Running',
    formal: 'Formal',
    loafers: 'Loafers',
    boots: 'Boots',
    flats: 'Flats',
    school: 'School',
    training: 'Training',
    casual: 'Casual',
  };
  const cat = catMap[product.category] || product.category || '';
  const style = styleMap[product.style] || product.style || '';
  return `${cat} ${style}`.trim();
}

export function getStockBadgeClasses(status) {
  if (status === 'Out of Stock') {
    return 'bg-red-50 text-red-700 border border-red-200';
  }
  if (status === 'Low Stock') {
    return 'bg-amber-50 text-amber-700 border border-amber-200';
  }
  return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
}

export const ORDER_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function getOrderStatusClasses(status) {
  switch (status) {
    case 'confirmed':
      return 'bg-indigo-50 text-indigo-700 border border-indigo-200';
    case 'shipped':
      return 'bg-sky-50 text-sky-700 border border-sky-200';
    case 'delivered':
      return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
    case 'cancelled':
      return 'bg-red-50 text-red-700 border border-red-200';
    case 'pending':
    default:
      return 'bg-amber-50 text-amber-700 border border-amber-200';
  }
}

export function buildProductFormData(fields, imageFile, sizeMap) {
  const formData = new FormData();
  formData.append('name', fields.name.trim());
  formData.append('sku', fields.sku.trim());
  formData.append('category', fields.category);
  formData.append('style', fields.style);
  formData.append('price', String(Number(fields.price || 0)));
  if (fields.original_price) {
    formData.append('original_price', String(Number(fields.original_price)));
  }
  formData.append('color_name', fields.color_name || 'Purple');
  formData.append('color_hex', fields.color_hex || '#6D28D9');
  formData.append(
    'available_colors',
    JSON.stringify(
      fields.available_colors?.length
        ? fields.available_colors
        : [{ name: fields.color_name || 'Purple', hex: fields.color_hex || '#6D28D9' }]
    )
  );
  formData.append('description', fields.description || '');
  formData.append('badge', fields.badge || '');
  formData.append('is_new_arrival', String(Boolean(fields.is_new_arrival)));
  formData.append('is_best_seller', String(Boolean(fields.is_best_seller)));

  const sizeArray = Object.entries(sizeMap).map(([size, quantity]) => ({
    size,
    quantity: Math.max(0, parseInt(quantity || 0, 10) || 0),
  }));
  formData.append('size_stocks', JSON.stringify(sizeArray));

  if (imageFile) {
    formData.append('image', imageFile);
  }
  return formData;
}
