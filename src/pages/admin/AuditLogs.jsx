import { useState } from 'react';
import { ErrorBox, PageHeader, PageLoader, Pagination, SearchInput } from '../../components/ui.jsx';
import { useApi } from '../../hooks/useApi.js';
import { formatDateTime } from '../../utils/format.js';

const TONE = { SUCCESS: 'bg-emerald-50 text-emerald-700', DENIED: 'bg-rose-50 text-rose-700', FLAGGED: 'bg-rose-50 text-rose-700', WARNING: 'bg-amber-50 text-amber-700', ERROR: 'bg-rose-100 text-rose-800' };

export default function AuditLogs() {
  const [q, setQ] = useState({ search: '', page: 1 });
  const { data, error, loading, reload } = useApi('getAuditLogs', { ...q, pageSize: 30 }, [JSON.stringify(q)]);
  return (
    <div>
      <PageHeader title="Audit logs" subtitle="Sign-ins, admin changes, submissions, tab-switch flags and denied access attempts." actions={<button className="btn-outline" onClick={reload}>Refresh</button>} />
      <div className="mb-4 max-w-md"><SearchInput value={q.search} onChange={(v) => setQ({ search: v, page: 1 })} placeholder="Filter by action, user or text…" /></div>
      <ErrorBox error={error} onRetry={reload} />
      {loading && !data ? <PageLoader /> : data && (
        <>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Time</th><th>User</th><th>Action</th><th>Description</th><th>Status</th></tr></thead>
            <tbody>{data.items.map((l) => (
              <tr key={l.Log_ID}>
                <td className="whitespace-nowrap text-xs">{formatDateTime(l.Timestamp)}</td>
                <td className="font-mono text-xs">{l.User_ID}</td>
                <td className="whitespace-nowrap font-semibold text-navy-900">{l.Action}</td>
                <td className="max-w-lg text-slate-600">{l.Description}</td>
                <td><span className={`badge ${TONE[l.Status] || 'bg-slate-100 text-slate-600'}`}>{l.Status}</span></td>
              </tr>
            ))}</tbody>
          </table></div>
          <Pagination {...data} onPage={(p) => setQ({ ...q, page: p })} />
        </>
      )}
    </div>
  );
}
