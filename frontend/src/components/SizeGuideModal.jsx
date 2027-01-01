import React, { useState } from 'react';
import { X, Ruler } from 'lucide-react';

const SIZE_CHARTS = {
  men: [
    { uk: 'UK 6', us: '7', eu: '40', cm: '25.0' },
    { uk: 'UK 7', us: '8', eu: '41', cm: '25.8' },
    { uk: 'UK 8', us: '9', eu: '42', cm: '26.7' },
    { uk: 'UK 9', us: '10', eu: '43', cm: '27.5' },
    { uk: 'UK 10', us: '11', eu: '44', cm: '28.3' },
    { uk: 'UK 11', us: '12', eu: '45', cm: '29.2' },
  ],
  women: [
    { uk: 'UK 2', us: '4.5', eu: '35', cm: '21.5' },
    { uk: 'UK 3', us: '5.5', eu: '36', cm: '22.4' },
    { uk: 'UK 4', us: '6.5', eu: '37', cm: '23.2' },
    { uk: 'UK 5', us: '7.5', eu: '38', cm: '24.1' },
    { uk: 'UK 6', us: '8.5', eu: '39', cm: '24.9' },
    { uk: 'UK 7', us: '9.5', eu: '40', cm: '25.7' },
    { uk: 'UK 8', us: '10.5', eu: '41', cm: '26.5' },
  ],
  kids: [
    { uk: '11C', us: '11.5C', eu: '28.5', cm: '17.5' },
    { uk: '12C', us: '12.5C', eu: '30', cm: '18.4' },
    { uk: '1Y', us: '1.5Y', eu: '33', cm: '20.0' },
    { uk: '2Y', us: '2.5Y', eu: '34', cm: '20.8' },
    { uk: '3Y', us: '3.5Y', eu: '35.5', cm: '21.6' },
  ],
};

export default function SizeGuideModal({ isOpen, onClose }) {
  const [tab, setTab] = useState('men');

  if (!isOpen) return null;

  const rows = SIZE_CHARTS[tab] || SIZE_CHARTS.men;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-purple-100 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-[#0D0A16] via-[#1B1035] to-[#0D0A16] px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <Ruler className="w-5 h-5 text-[#FACC15]" />
            <div>
              <h3 className="font-display font-bold text-lg">NT Footwear Size Guide</h3>
              <p className="text-xs text-purple-200">Standard UK / US / EU & Foot Length (CM)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-gray-300 hover:text-white transition"
            aria-label="Close Size Guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex gap-2 bg-[#F6F5FA] p-1 rounded-xl">
            {[
              { id: 'men', label: "Men's" },
              { id: 'women', label: "Women's" },
              { id: 'kids', label: "Kids'" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition ${
                  tab === t.id
                    ? 'bg-[#6D28D9] text-white shadow-sm'
                    : 'text-gray-600 hover:text-[#160F29]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="overflow-hidden rounded-xl border border-purple-100">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F6F5FA] text-[#160F29] font-bold">
                <tr>
                  <th className="px-4 py-2.5">UK Size</th>
                  <th className="px-4 py-2.5">US Size</th>
                  <th className="px-4 py-2.5">EU Size</th>
                  <th className="px-4 py-2.5">Foot Length (cm)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((r) => (
                  <tr key={r.uk} className="hover:bg-purple-50/40">
                    <td className="px-4 py-2.5 font-bold text-[#6D28D9]">{r.uk}</td>
                    <td className="px-4 py-2.5 text-gray-700">{r.us}</td>
                    <td className="px-4 py-2.5 text-gray-700">{r.eu}</td>
                    <td className="px-4 py-2.5 text-gray-700">{r.cm} cm</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
            <strong>Pro Fit Tip:</strong> Measure your heel-to-toe length in the evening while standing. If you are between sizes or have wider feet, we recommend sizing up by 1 UK size for all-day comfort.
          </div>
        </div>
      </div>
    </div>
  );
}
