import { demoResetAndReload } from '../services/demoControls.js';

/** Visible only in the hosted demo build. */
export default function DemoBanner() {
  if (import.meta.env.VITE_DEMO_BACKEND !== 'browser') return null;
  return (
    <div className="relative z-[60] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-amber-400 px-4 py-1.5 text-center text-xs font-semibold text-navy-950">
      <span>DEMO · sample data in your browser · Google sign-in simulated · not connected to Google Sheets</span>
      <button className="underline" onClick={demoResetAndReload}>Reset demo</button>
    </div>
  );
}
