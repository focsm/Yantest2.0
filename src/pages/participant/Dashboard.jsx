import { Link } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { EmptyState, ErrorBox, PageLoader } from '../../components/ui.jsx';
import { useApi } from '../../hooks/useApi.js';
import { useAuth } from '../../hooks/useAuth.jsx';
import { formatDateTime } from '../../utils/format.js';

const STATE_UI = {
  AVAILABLE: { label: 'Available', cls: 'bg-emerald-50 text-emerald-700', cta: 'View instructions' },
  RETAKE_AVAILABLE: { label: 'Attempt available', cls: 'bg-emerald-50 text-emerald-700', cta: 'View instructions' },
  IN_PROGRESS: { label: 'In progress', cls: 'bg-sky-50 text-brand-700', cta: 'Resume assessment' },
  UPCOMING: { label: 'Opens soon', cls: 'bg-amber-50 text-amber-700' },
  EXPIRED: { label: 'Window closed', cls: 'bg-slate-100 text-slate-600' },
  COMPLETED: { label: 'Submitted', cls: 'bg-navy-50 text-navy-800' }
};

export default function ParticipantDashboard() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useApi('getAssignedAssessments');

  return (
    <div className="animate-fade-up">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-brand-700 p-6 text-white shadow-card sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-sky-400/20 blur-2xl" />
        <p className="text-sm font-semibold tracking-[0.2em] text-sky-300">WELCOME</p>
        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Hello, {user?.Full_Name?.split(' ')[0] || 'there'}</h1>
        <p className="mt-2 max-w-xl text-sm text-slate-200">Your assigned assessments are below. Read the instructions carefully before you start — the timer begins the moment you start the test.</p>
      </section>

      <h2 className="mb-3 mt-8 text-lg font-bold text-navy-900">My assessments</h2>
      {loading && <PageLoader />}
      <ErrorBox error={error} onRetry={reload} />
      {data && data.length === 0 && <EmptyState title="No assessments assigned yet" text="When Yantrix assigns you an assessment it will appear here." />}
      <div className="grid gap-4 md:grid-cols-2">
        {data?.map((a) => {
          const ui = STATE_UI[a.State] || STATE_UI.EXPIRED;
          return (
            <article key={a.Assignment_ID} className="card flex flex-col p-6">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-bold text-navy-900">{a.Assessment_Name}</h3>
                <span className={`badge shrink-0 ${ui.cls}`}>{ui.label}</span>
              </div>
              <p className="mt-2 text-sm text-slate-500">{a.Description}</p>
              <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-slate-50 p-3"><dt className="text-[11px] font-semibold uppercase text-slate-500">Duration</dt><dd className="mt-1 font-bold text-navy-900">{a.Total_Duration} min</dd></div>
                <div className="rounded-xl bg-slate-50 p-3"><dt className="text-[11px] font-semibold uppercase text-slate-500">Questions</dt><dd className="mt-1 font-bold text-navy-900">{a.Section_A_Question_Count + a.Section_B_Question_Count}</dd></div>
                <div className="rounded-xl bg-slate-50 p-3"><dt className="text-[11px] font-semibold uppercase text-slate-500">Attempts</dt><dd className="mt-1 font-bold text-navy-900">{a.Attempts_Used}/{a.Max_Attempts}</dd></div>
              </dl>
              <div className="mt-4 space-y-1 text-xs text-slate-500">
                {a.Domain_Name && <div>Technical domain: <span className="font-semibold text-navy-900">{a.Domain_Name}</span></div>}
                {a.Available_From && <div>Opens: {formatDateTime(a.Available_From)}</div>}
                {a.Available_Until && <div>Closes: {formatDateTime(a.Available_Until)}</div>}
              </div>
              <div className="mt-6 flex-1" />
              {ui.cta ? (
                <Link to={a.State === 'IN_PROGRESS' ? `/exam/${a.Active_Attempt_ID}` : `/assessment/${a.Assignment_ID}`} className="btn-primary w-full py-3">
                  {ui.cta}<Icon name="arrowRight" className="h-4 w-4" />
                </Link>
              ) : a.State === 'COMPLETED' ? (
                <div className="rounded-xl bg-navy-50 px-4 py-3 text-center text-sm text-navy-800">Submitted. Thank you — Yantrix will contact you about next steps.</div>
              ) : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}
