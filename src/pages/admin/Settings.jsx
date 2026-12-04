import { useState } from 'react';
import { useToast } from '../../components/Toast.jsx';
import { ErrorBox, PageHeader, PageLoader } from '../../components/ui.jsx';
import { useApi } from '../../hooks/useApi.js';
import { api } from '../../services/api.js';

export default function Settings() {
  const toast = useToast();
  const { data, error, loading, reload } = useApi('getConfiguration');
  const [drafts, setDrafts] = useState({});
  const save = async (row) => {
    try { await api('updateConfiguration', { Config_Key: row.Config_Key, Config_Value: drafts[row.Config_Key], Description: row.Description }); toast(`${row.Config_Key} saved`, 'success'); setDrafts((d) => { const n = { ...d }; delete n[row.Config_Key]; return n; }); reload(); }
    catch (e) { toast(e.message, 'error'); }
  };
  return (
    <div>
      <PageHeader title="Settings" subtitle="Application rules stored in the CONFIGURATION sheet. Secrets (spreadsheet ID, client ID, admin emails) live in Script Properties and are never shown here." />
      <ErrorBox error={error} onRetry={reload} />
      {loading ? <PageLoader /> : (
        <div className="space-y-3">
          {data.map((row) => {
            const value = drafts[row.Config_Key] ?? String(row.Config_Value);
            const long = value.length > 80 || value.includes('\n');
            return (
              <div key={row.Config_Key} className="card p-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                  <div className="font-mono text-sm font-semibold text-navy-900">{row.Config_Key}</div>
                  <div className="text-xs text-slate-500">{row.Description}</div>
                </div>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  {long ? <textarea className="input min-h-[140px]" value={value} onChange={(e) => setDrafts({ ...drafts, [row.Config_Key]: e.target.value })} />
                    : <input className="input" value={value} onChange={(e) => setDrafts({ ...drafts, [row.Config_Key]: e.target.value })} />}
                  <button className="btn-primary shrink-0 self-start" disabled={drafts[row.Config_Key] === undefined} onClick={() => save(row)}>Save</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
