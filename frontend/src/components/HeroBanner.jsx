import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { resolveMediaUrl } from '../api/client';

const DEFAULT_ROTATION_SHOES = [
  '/media/shoes/nt-cr-013.png',
  '/media/shoes/nt-vs-008.png',
  '/media/shoes/nt-cb-003.png',
];

export default function HeroBanner({
  breadcrumbs = [],
  titleWhite,
  titleYellow,
  titleOrder = 'yellow-first',
  subtitle,
  badge,
  ctas = [],
  rightContent,
  rightImage = '/media/shoes/nt-ap-001.png',
  rightImages,
  rightAlt = 'NT Footwear Featured Sneaker',
}) {
  const rightImagesKey = JSON.stringify(rightImages || []);
  const showcaseImages = useMemo(() => {
    const parsed = JSON.parse(rightImagesKey);
    const list =
      Array.isArray(parsed) && parsed.length > 0
        ? parsed
        : [rightImage, ...DEFAULT_ROTATION_SHOES];
    return Array.from(new Set(list.filter(Boolean)));
  }, [rightImage, rightImagesKey]);

  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    setActiveIdx(0);
  }, [showcaseImages]);

  useEffect(() => {
    if (rightContent || showcaseImages.length <= 1) return undefined;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % showcaseImages.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [rightContent, showcaseImages.length, activeIdx]);

  const safeIdx = activeIdx % Math.max(1, showcaseImages.length);

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#0D0A16] via-[#1B1035] to-[#0D0A16] text-white">
      {/* Glowing radial purple aura */}
      <div
        className="pointer-events-none absolute -top-24 right-10 w-[440px] h-[440px] rounded-full opacity-45 blur-3xl"
        style={{ background: 'radial-gradient(circle, #7C3AED 0%, transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-24 left-1/4 w-[320px] h-[320px] rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, #6D28D9 0%, transparent 70%)' }}
      />

      {/* Yellow & purple diagonal geometric slashes */}
      <div
        className="pointer-events-none absolute top-0 right-0 w-72 h-full opacity-20"
        style={{
          background:
            'repeating-linear-gradient(-35deg, transparent, transparent 28px, rgba(124,58,237,0.35) 28px, rgba(124,58,237,0.35) 30px)',
        }}
      />
      <div
        className="pointer-events-none absolute bottom-0 right-0 w-44 h-16 bg-gradient-to-tl from-[#FACC15] to-[#F5B818] opacity-90"
        style={{ clipPath: 'polygon(100% 0, 0 100%, 100% 100%)' }}
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-11">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-3">
            {breadcrumbs.length > 0 && (
              <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-purple-200/80">
                {breadcrumbs.map((crumb, idx) => (
                  <React.Fragment key={`${crumb.label}-${idx}`}>
                    {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-purple-400" />}
                    {crumb.to ? (
                      <Link to={crumb.to} className="hover:text-[#FACC15] transition-colors">
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="text-white font-medium">{crumb.label}</span>
                    )}
                  </React.Fragment>
                ))}
              </nav>
            )}

            {badge && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-[#6D28D9]/80 border border-purple-400/40 text-[#FACC15]">
                {badge}
              </span>
            )}

            <h1 className="font-display font-black tracking-tight text-3xl sm:text-4xl lg:text-[42px] leading-tight uppercase">
              {titleOrder === 'white-first' ? (
                <>
                  <span className="text-white">{titleWhite} </span>
                  <span className="text-[#FACC15]">{titleYellow}</span>
                </>
              ) : (
                <>
                  <span className="text-[#FACC15]">{titleYellow} </span>
                  <span className="text-white">{titleWhite}</span>
                </>
              )}
            </h1>

            {subtitle && (
              <p className="text-sm sm:text-base text-purple-100/85 max-w-xl leading-relaxed">
                {subtitle}
              </p>
            )}

            {ctas.length > 0 && (
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {ctas.map((cta, idx) => {
                  const baseClass =
                    cta.variant === 'outline'
                      ? 'px-5 py-2.5 rounded-full border border-white/40 text-white hover:border-[#FACC15] hover:text-[#FACC15] font-semibold text-sm transition'
                      : 'px-5 py-2.5 rounded-full bg-[#FACC15] hover:bg-[#F5B818] text-[#160F29] font-bold text-sm shadow-md transition inline-flex items-center gap-1.5';

                  if (cta.to) {
                    return (
                      <Link key={idx} to={cta.to} className={baseClass}>
                        {cta.label}
                      </Link>
                    );
                  }
                  return (
                    <button key={idx} type="button" onClick={cta.onClick} className={baseClass}>
                      {cta.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 flex flex-col items-center lg:items-end">
            {rightContent || (
              <div className="flex flex-col items-center w-full max-w-sm">
                <div className="relative w-full h-52 sm:h-60 flex items-center justify-center">
                  {/* Dark neon spotlight stage (zero white box) */}
                  <div
                    className="pointer-events-none absolute w-64 h-64 rounded-full opacity-60 blur-2xl"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(124,58,237,0.65) 0%, rgba(250,204,21,0.22) 55%, transparent 75%)',
                    }}
                  />
                  <div className="pointer-events-none absolute w-56 h-56 rounded-full border border-purple-400/35 shadow-[0_0_55px_rgba(124,58,237,0.45)]" />
                  <div className="pointer-events-none absolute w-44 h-44 rounded-full border border-[#FACC15]/30 rotate-12" />

                  {/* Floating ground shadow */}
                  <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 w-52 h-6 rounded-full bg-black/70 blur-md" />

                  {showcaseImages.map((imgSrc, idx) => (
                    <img
                      key={imgSrc}
                      src={resolveMediaUrl(imgSrc)}
                      alt={rightAlt}
                      className={`absolute z-[1] w-72 sm:w-80 h-44 sm:h-52 object-contain drop-shadow-[0_22px_32px_rgba(0,0,0,0.75)] transition-all duration-700 ease-out ${
                        idx === safeIdx
                          ? 'opacity-100 -rotate-12 scale-100 hover:-rotate-6 hover:scale-105'
                          : 'opacity-0 -rotate-6 scale-90 pointer-events-none'
                      }`}
                    />
                  ))}
                </div>

                {showcaseImages.length > 1 && (
                  <div className="flex items-center gap-1.5 mt-1 z-10" aria-label="Featured shoe rotation">
                    {showcaseImages.map((imgSrc, idx) => (
                      <button
                        key={imgSrc}
                        type="button"
                        onClick={() => setActiveIdx(idx)}
                        aria-label={`Show featured shoe ${idx + 1}`}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          idx === safeIdx
                            ? 'w-5 bg-[#FACC15]'
                            : 'w-1.5 bg-white/35 hover:bg-white/60'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
