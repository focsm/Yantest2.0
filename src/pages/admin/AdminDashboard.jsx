import { Link } from 'react-router-dom';
import { ErrorBox, PageHeader, PageLoader, StatCard, StatusBadge } from '../../components/ui.jsx';
import { useApi } from '../../hooks/useApi.js';
import { formatDateTime } from '../../utils/format.js';

export default function AdminDashboard() {
  const { data, error, loading, reload } = useApi('getDashboard');
  if (loading) return <PageLoader />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const t = data.totals;
  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Live overview of participants and assessments" actions={<button className="btn-outline" onClick={reload}>Refresh</button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total participants" value={t.participants} icon="users" />
        <StatCard label="Total assessments" value={t.assessments} icon="clipboard" tone="blue" hint={`${t.activeAssessments} active`} />
        <StatCard label="Completed attempts" value={t.completedAttempts} icon="check" tone="green" hint={`${t.inProgressAttempts} in progress now`} />
        <StatCard label="Pending participants" value={t.pendingParticipants} icon="clock" tone="amber" hint="Active, not yet attempted" />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active assessments" value={t.activeAssessments} icon="layers" tone="violet" />
        <StatCard label="In progress" value={t.inProgressAttempts} icon="refresh" tone="blue" />
        <StatCard label="Tab-switch flags" value={t.malpracticeFlags} icon="flag" tone="rose" hint={<Link className="underline" to="/admin/reports?flagged=1">View flagged attempts</Link>} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Bars title="Domain-wise participation" rows={data.domainParticipation} />
        <Bars title="Batch-wise participation" rows={data.batchParticipation} />
      </div>

      <div className="card mt-6 p-5">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-bold text-navy-900">Recent submissions</h2><Link to="/admin/reports" className="text-sm font-semibold text-brand-600">All reports →</Link></div>
        {data.recentSubmissions.length === 0 ? <p className="text-sm text-slate-500">No submissions yet.</p> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Attempt</th><th>Participant</th><th>Assessment</th><th>Submitted</th><th>Status</th></tr></thead>
            <tbody>{data.recentSubmissions.map((s) => (
              <tr key={s.Attempt_ID}><td className="font-mono text-xs">{s.Attempt_ID}</td><td className="font-mono text-xs">{s.Participant_ID}</td><td>{s.Assessment_ID}</td><td>{formatDateTime(s.Submission_Time)}</td><td><StatusBadge value={s.Attempt_Status} /></td></tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}

function Bars({ title, rows }) {
  const max = Math.max(1, ...rows.map((r) => r.registered));
  return (
    <div className="card p-5">
      <h2 className="font-bold text-navy-900">{title}</h2>
      <div className="mt-1 flex gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-navy-200" />Registered</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-brand-600" />Attempted</span>
      </div>
      {rows.length === 0 ? <p className="mt-4 text-sm text-slate-500">No participants yet.</p> : (
        <div className="mt-4 space-y-3">
          {rows.map((r) => (
            <div key={r.name}>
              <div className="mb-1 flex justify-between text-sm"><span className="truncate pr-2 text-slate-700">{r.name}</span><span className="shrink-0 font-semibold text-navy-900">{r.attempted}/{r.registered}</span></div>
              <div className="relative h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div className="absolute inset-y-0 left-0 rounded-full bg-navy-200" style={{ width: `${(r.registered / max) * 100}%` }} />
                <div className="absolute inset-y-0 left-0 rounded-full bg-brand-600" style={{ width: `${(r.attempted / max) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
