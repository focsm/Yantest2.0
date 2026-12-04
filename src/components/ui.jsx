import Icon from './Icon.jsx';

export function Spinner({ className = 'h-5 w-5' }) {
  return <span className={`inline-block animate-spin rounded-full border-2 border-current border-r-transparent ${className}`} aria-label="Loading" />;
}

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-slate-500">
      <Spinner className="h-7 w-7 text-brand-600" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function ErrorBox({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2"><Icon name="warning" className="mt-0.5 h-4 w-4 shrink-0" />{error.message || String(error)}</div>
      {onRetry && <button className="btn-outline py-1.5" onClick={onRetry}><Icon name="refresh" className="h-4 w-4" />Retry</button>}
    </div>
  );
}

export function EmptyState({ title, text, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-12 text-center">
      <div className="mb-3 rounded-full bg-navy-50 p-3 text-navy-700"><Icon name="list" /></div>
      <div className="font-semibold text-navy-900">{title}</div>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, icon, tone = 'navy', hint }) {
  const tones = {
    navy: 'bg-navy-50 text-navy-800', blue: 'bg-sky-50 text-brand-700', green: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700', rose: 'bg-rose-50 text-rose-700', violet: 'bg-violet-50 text-violet-700'
  };
  return (
    <div className="card animate-fade-up p-5">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div>
          <div className="mt-2 text-3xl font-extrabold text-navy-900">{value ?? '—'}</div>
          {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
        </div>
        <div className={`rounded-xl p-2.5 ${tones[tone]}`}><Icon name={icon} /></div>
      </div>
    </div>
  );
}

export function Field({ label, children, hint, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function StatusBadge({ value }) {
  const map = {
    Active: 'bg-emerald-50 text-emerald-700', Inactive: 'bg-slate-100 text-slate-600', Pending: 'bg-amber-50 text-amber-700',
    Suspended: 'bg-rose-50 text-rose-700', Draft: 'bg-slate-100 text-slate-600', Closed: 'bg-slate-200 text-slate-700',
    IN_PROGRESS: 'bg-sky-50 text-brand-700', SUBMITTED: 'bg-emerald-50 text-emerald-700', AUTO_SUBMITTED: 'bg-amber-50 text-amber-700',
    AUTO_SUBMITTED_MALPRACTICE: 'bg-rose-50 text-rose-700', Easy: 'bg-emerald-50 text-emerald-700', Intermediate: 'bg-sky-50 text-brand-700',
    Advanced: 'bg-violet-50 text-violet-700', Admin: 'bg-navy-900 text-white', Participant: 'bg-navy-50 text-navy-800'
  };
  const labels = { AUTO_SUBMITTED_MALPRACTICE: 'Tab switch (flagged)', AUTO_SUBMITTED: 'Auto-submitted', IN_PROGRESS: 'In progress', SUBMITTED: 'Submitted' };
  return <span className={`badge ${map[value] || 'bg-slate-100 text-slate-600'}`}>{labels[value] || value || '—'}</span>;
}

export function Pagination({ page, totalPages, total, onPage }) {
  if (!totalPages || totalPages <= 1) return total != null ? <div className="mt-3 text-xs text-slate-500">{total} record(s)</div> : null;
  return (
    <div className="mt-4 flex items-center justify-between text-sm">
      <span className="text-slate-500">Page {page} of {totalPages} · {total} records</span>
      <div className="flex gap-2">
        <button className="btn-outline py-1.5" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        <button className="btn-outline py-1.5" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search…' }) {
  return (
    <div className="relative">
      <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input className="input pl-9" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

export function ConfirmModalBody({ text }) {
  return <p className="text-sm text-slate-600">{text}</p>;
}
