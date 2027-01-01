import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  Footprints,
  Trophy,
  BadgeCheck,
  Gem,
  Cpu,
  Headphones,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import HeroBanner from '../components/HeroBanner';

const MILESTONES = [
  {
    icon: ShoppingBag,
    metric: '500K+',
    label: 'Happy Customers Across India',
  },
  {
    icon: Footprints,
    metric: '150+',
    label: 'Unique Footwear Designs',
  },
  {
    icon: Trophy,
    metric: '50+',
    label: 'Design & Material Awards',
  },
  {
    icon: BadgeCheck,
    metric: '100%',
    label: 'Quality & Comfort Guarantee',
  },
];

const CORE_VALUES = [
  {
    icon: Gem,
    title: 'Premium Quality',
    desc: 'We source only the finest breathable fabrics, durable rubber soles, and premium leather for lasting wear.',
  },
  {
    icon: Cpu,
    title: 'Innovation & Ergonomics',
    desc: 'Every shoe is engineered with memory-foam cushioning, shock absorption, and anatomical support.',
  },
  {
    icon: Headphones,
    title: 'Customer First',
    desc: 'Free shipping above ₹999, easy returns, and 24/7 dedicated support to ensure a seamless experience.',
  },
];

const FOUNDERS = [
  {
    name: 'Naveen Kumar T.',
    role: 'Co-Founder & CEO',
    initials: 'NK',
    bio: 'Passionate about creating footwear that blends cutting-edge athletic tech with daily lifestyle comfort.',
    accent: 'from-[#6D28D9] to-[#4C1D95]',
  },
  {
    name: 'Tharun R.',
    role: 'Co-Founder & Head of Design',
    initials: 'TR',
    bio: 'Master craftsman and lead designer dedicated to making style accessible and ergonomic.',
    accent: 'from-[#160F29] to-[#4C1D95]',
  },
];

export function AboutPage() {
  return (
    <div className="pb-14 space-y-10">
      <HeroBanner
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'About Us' }]}
        titleOrder="white-first"
        titleWhite="ABOUT"
        titleYellow="US"
        subtitle="CRAFTING COMFORT, DEFINING STYLE — Discover the story, mission, and craftsmanship behind NT Footwear — bringing premium footwear to every step of your life since 2018."
      />

      {/* Our Journey & Story */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#160F29]">
              Our Journey & Story
            </h2>
            <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
              Founded in 2018 in Ambur, Tamil Nadu — India’s renowned footwear craftsmanship hub —
              NT Footwear started with a simple vision: to create premium, durable, and stylish
              footwear accessible to everyone. What began as a passionate design workshop has grown
              into one of India’s fastest-growing footwear brands.
            </p>
            <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
              From running tracks to street style, casual walks to formal meetings, we design every
              silhouette with ultimate comfort, anatomical cushioning, and longevity in mind.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FACC15] hover:bg-[#F5B818] text-[#160F29] font-bold text-xs sm:text-sm shadow-sm transition"
              >
                <span>Explore Collection</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-purple-200 hover:border-[#6D28D9] text-[#160F29] font-bold text-xs sm:text-sm transition"
              >
                <span>Visit Our Ambur Store</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#160F29] via-[#26164A] to-[#0D0A16] p-6 sm:p-8 text-white shadow-card border border-purple-200/30">
              <div className="flex items-center justify-between mb-5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-[#FACC15]">
                  <Sparkles className="w-3.5 h-3.5" />
                  AMBUR DESIGN ATELIER · EST. 2018
                </span>
                <span className="text-xs text-purple-200 font-semibold">Hand-Finished Craft</span>
              </div>

              <div className="grid grid-cols-2 gap-4 items-center">
                <div className="group relative overflow-hidden bg-gradient-to-br from-[#110B22] via-[#1E113A] to-[#110B22] rounded-2xl p-4 h-44 flex items-center justify-center border border-purple-400/20">
                  <div
                    className="pointer-events-none absolute w-28 h-28 rounded-full opacity-55 blur-xl"
                    style={{ background: 'radial-gradient(circle, #7C3AED 0%, transparent 70%)' }}
                  />
                  <div className="pointer-events-none absolute w-28 h-28 rounded-full border border-purple-400/35" />
                  <div className="pointer-events-none absolute bottom-3 w-28 h-3 rounded-full bg-black/70 blur-md" />
                  <img
                    src="/media/shoes/nt-ap-001.png"
                    alt="NT Footwear Design Craft"
                    className="relative z-10 w-[88%] h-[88%] object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.75)] -rotate-6 group-hover:scale-110 group-hover:-translate-y-1 transition-all duration-300"
                  />
                </div>
                <div className="group relative overflow-hidden bg-gradient-to-br from-[#110B22] via-[#1E113A] to-[#110B22] rounded-2xl p-4 h-44 flex items-center justify-center border border-[#FACC15]/20">
                  <div
                    className="pointer-events-none absolute w-28 h-28 rounded-full opacity-45 blur-xl"
                    style={{ background: 'radial-gradient(circle, #FACC15 0%, transparent 70%)' }}
                  />
                  <div className="pointer-events-none absolute w-28 h-28 rounded-full border border-[#FACC15]/30" />
                  <div className="pointer-events-none absolute bottom-3 w-28 h-3 rounded-full bg-black/70 blur-md" />
                  <img
                    src="/media/shoes/nt-co-010.png"
                    alt="NT Footwear Leather Craft"
                    className="relative z-10 w-[88%] h-[88%] object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.75)] rotate-3 group-hover:scale-110 group-hover:-translate-y-1 transition-all duration-300"
                  />
                </div>
              </div>

              <p className="mt-5 text-xs text-purple-100/85 leading-relaxed">
                Every NT Footwear pair undergoes 32 quality checkpoints — from stitch tension and
                midsole rebound testing to breathable knit & leather finishing.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Numbers / Key Milestones */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#160F29] mb-5">
          Core Numbers / Key Milestones
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {MILESTONES.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.metric}
                className="bg-white rounded-2xl border border-purple-100 border-b-4 border-b-[#F5B818] shadow-card p-5 flex items-center gap-4"
              >
                <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                  <Icon className="w-6 h-6 text-[#6D28D9]" />
                </div>
                <div>
                  <p className="font-display font-black text-2xl sm:text-3xl text-[#160F29]">
                    {m.metric}
                  </p>
                  <p className="text-xs text-gray-500 font-medium leading-snug">{m.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Our Core Values */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#160F29] mb-5">
          Our Core Values
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {CORE_VALUES.map((val) => {
            const Icon = val.icon;
            return (
              <div
                key={val.title}
                className="bg-white rounded-2xl border border-purple-100 border-b-4 border-b-[#F5B818] shadow-card p-6 flex items-start gap-4"
              >
                <div className="w-11 h-11 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-[#6D28D9]" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display font-bold text-base text-[#160F29]">{val.title}</h3>
                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">{val.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Meet Our Founders */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#160F29] mb-5">
          Meet Our Founders
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {FOUNDERS.map((f) => (
            <div
              key={f.name}
              className="bg-white rounded-2xl border border-purple-100 shadow-card p-6 flex flex-col sm:flex-row items-center sm:items-start gap-5"
            >
              <div
                className={`w-20 h-20 rounded-full bg-gradient-to-br ${f.accent} text-white flex items-center justify-center font-display font-black text-2xl shrink-0 ring-4 ring-purple-100 shadow-md`}
              >
                {f.initials}
              </div>
              <div className="space-y-1.5 text-center sm:text-left">
                <h3 className="font-display font-extrabold text-lg text-[#160F29]">{f.name}</h3>
                <p className="text-xs font-bold uppercase tracking-wider text-[#6D28D9]">{f.role}</p>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed pt-1">{f.bio}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default AboutPage;
