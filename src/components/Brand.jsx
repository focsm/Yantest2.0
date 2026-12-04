import { BRAND } from '../utils/constants.js';

/** Full logo on its native black panel (the artwork has a black background). */
export function LogoPanel({ className = '' }) {
  return (
    <div className={`overflow-hidden rounded-2xl bg-black ${className}`}>
      <img src={`${import.meta.env.BASE_URL}yantrix-logo.png`} alt={`${BRAND.name} — ${BRAND.tagline}`} className="h-full w-full object-contain" />
    </div>
  );
}

/** Compact mark + wordmark for headers (header bar is black so the mark blends in). */
export function BrandMark({ subtitle, light = true }) {
  return (
    <div className="flex items-center gap-3">
      <img src={`${import.meta.env.BASE_URL}yantrix-mark.png`} alt="" className="h-9 w-9 rounded-lg" />
      <div className="leading-tight">
        <div className={`text-[15px] font-extrabold tracking-[0.18em] ${light ? 'text-white' : 'text-navy-900'}`}>YANTRIX</div>
        <div className={`text-[10px] font-semibold tracking-[0.22em] ${light ? 'text-sky-300' : 'text-brand-600'}`}>{subtitle || BRAND.tagline}</div>
      </div>
    </div>
  );
}
