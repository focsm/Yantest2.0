import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import Modal from '../../components/Modal.jsx';
import { useToast } from '../../components/Toast.jsx';
import { EmptyState, ErrorBox, PageHeader, PageLoader, Pagination, SearchInput, StatusBadge } from '../../components/ui.jsx';
import { useApi } from '../../hooks/useApi.js';
import { api } from '../../services/api.js';
import { downloadCsv } from '../../utils/csv.js';
import { formatDateTime, parseJson } from '../../utils/format.js';

export default function Reports() {
  const toast = useToast();
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({ Assessment_ID: '', Domain_ID: '', Batch: '', search: '', flaggedOnly: params.get('flagged') === '1', page: 1 });
  const { data, error, loading, reload } = useApi('getReports', { ...filters, pageSize: 20 }, [JSON.stringify(filters)]);
  const { data: assessments } = useApi('getAssessments');
  const { data: domains } = useApi('getDomains');
  const { data: batches } = useApi('getBatches');
  const [detail, setDetail] = useState(null);
  const setF = (k) => (v) => setFilters({ ...filters, [k]: v, page: 1 });

  const exportCsv = async () => {
    try { const r = await api('exportReports', filters); downloadCsv(r.filename, r.csv); toast(`Exported ${r.count} row(s)`, 'success'); } catch (e) { toast(e.message, 'error'); }
  };
  const open = async (row) => { try { setDetail(await api('getReportDetail', { Attempt_ID: row.Attempt_ID })); } catch (e) { toast(e.message, 'error'); } };
  const reevaluate = async () => {
    try { await api('reevaluateAttempt', { Attempt_ID: detail.attempt.Attempt_ID }); setDetail(await api('getReportDetail', { Attempt_ID: detail.attempt.Attempt_ID })); reload(); toast('Re-evaluated', 'success'); } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <div>
      <PageHeader title="Evaluation reports" subtitle="Private to administrators. Participants never see these results."
        actions={<button className="btn-primary" onClick={exportCsv}><Icon name="download" className="h-4 w-4" />Export to Excel (CSV)</button>} />
      <div className="mb-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <SearchInput value={filters.search} onChange={setF('search')} placeholder="Search name or email…" />
        <select className="input" value={filters.Assessment_ID} onChange={(e) => setF('Assessment_ID')(e.target.value)}><option value="">All assessments</option>{assessments?.map((a) => <option key={a.Assessment_ID} value={a.Assessment_ID}>{a.Assessment_Name}</option>)}</select>
        <select className="input" value={filters.Domain_ID} onChange={(e) => setF('Domain_ID')(e.target.value)}><option value="">All domains</option>{domains?.filter((d) => d.Domain_ID !== 'APTITUDE').map((d) => <option key={d.Domain_ID} value={d.Domain_ID}>{d.Domain_Name}</option>)}</select>
        <select className="input" value={filters.Batch} onChange={(e) => setF('Batch')(e.target.value)}><option value="">All batches</option>{batches?.filter((b) => b.Batch !== '(no batch)').map((b) => <option key={b.Batch}>{b.Batch}</option>)}</select>
        <label className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 text-sm"><input type="checkbox" className="h-4 w-4 accent-rose-600" checked={filters.flaggedOnly} onChange={(e) => setF('flaggedOnly')(e.target.checked)} />Tab-switch flagged only</label>
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading && !data ? <PageLoader /> : data?.items.length === 0 ? <EmptyState title="No results yet" text="Results appear here as soon as participants submit." /> : data && (
        <>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Participant</th><th>Assessment / domain</th><th>Overall</th><th>Aptitude</th><th>Technical</th><th>Attempted</th><th>Time</th><th>Status</th><th /></tr></thead>
            <tbody>{data.items.map((r) => (
              <tr key={r.Result_ID}>
                <td><div className="font-semibold text-navy-900">{r.Full_Name}</div><div className="text-xs text-slate-500">{r.Email}</div><div className="text-xs text-slate-400">{r.Batch}</div></td>
                <td><div className="text-sm">{r.Assessment_Name}</div><div className="text-xs text-slate-500">{r.Domain}</div></td>
                <td className="text-lg font-extrabold text-navy-900">{r.Overall_Performance}</td>
                <td className="whitespace-nowrap">{r.Aptitude_Performance}</td>
                <td className="whitespace-nowrap">{r.Technical_Performance}</td>
                <td className="whitespace-nowrap">{r.Attempted_Questions}/{r.Total_Questions}<div className="text-xs text-slate-500">✓ {r.Correct_Answers} · ✗ {r.Incorrect_Answers}</div></td>
                <td className="whitespace-nowrap">{r.Time_Taken_Minutes} min<div className="text-xs text-slate-500">{formatDateTime(r.Submission_Time)}</div></td>
                <td><StatusBadge value={r.Attempt_Status} /></td>
                <td><button className="btn-outline py-1.5" onClick={() => open(r)}>View</button></td>
              </tr>
            ))}</tbody>
          </table></div>
          <Pagination {...data} onPage={(p) => setFilters({ ...filters, page: p })} />
        </>
      )}
      <Modal open={!!detail} title={detail ? `${detail.participant.Full_Name} — ${detail.attempt.Attempt_ID}` : ''} onClose={() => setDetail(null)} size="xl"
        footer={<button className="btn-outline" onClick={reevaluate}><Icon name="refresh" className="h-4 w-4" />Re-evaluate</button>}>
        {detail && <ReportDetail d={detail} />}
      </Modal>
    </div>
  );
}

function ReportDetail({ d }) {
  const r = d.result || {};
  const topics = parseJson(r.Topic_Performance, {});
  const domains = parseJson(r.Domain_Performance, {});
  return (
    <div className="space-y-6 text-sm">
      {d.attempt.Attempt_Status === 'AUTO_SUBMITTED_MALPRACTICE' && (
        <div className="flex items-center gap-2 rounded-xl bg-rose-50 px-4 py-3 text-rose-800"><Icon name="flag" className="h-4 w-4" />Auto-submitted after the participant left the test window (tab switches: {d.attempt.Tab_Switch_Count}).</div>
      )}
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[['Overall', r.Overall_Performance], ['Aptitude', r.Aptitude_Performance], ['Technical', r.Technical_Performance], ['Attempted', `${r.Attempted_Questions}/${r.Total_Questions}`], ['Correct / wrong', `${r.Correct_Answers} / ${r.Incorrect_Answers}`], ['Time taken', `${r.Time_Taken_Minutes} min`]].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-slate-50 p-3"><div className="text-[11px] font-semibold uppercase text-slate-500">{k}</div><div className="mt-1 font-bold text-navy-900">{v ?? '—'}</div></div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Breakdown title="Domain-wise" data={domains} />
        <Breakdown title="Topic-wise" data={topics} />
      </div>
      <div>
        <h3 className="mb-2 font-bold text-navy-900">Responses</h3>
        <div className="table-wrap"><table className="table">
          <thead><tr><th>#</th><th>Question</th><th>Topic</th><th>Selected</th><th>Correct</th><th>Result</th></tr></thead>
          <tbody>{d.responses.map((x) => (
            <tr key={x.Question_ID}>
              <td>{x.Sequence}<div className="text-[10px] text-slate-400">{x.Section}</div></td>
              <td className="max-w-md"><div className="line-clamp-3 whitespace-pre-wrap">{x.Question_Text}</div><div className="text-[11px] text-slate-400">{x.Question_Type} · {x.Difficulty}</div></td>
              <td className="text-xs">{x.Topic}</td>
              <td className="font-mono">{x.Selected_Answer || '—'}</td>
              <td className="font-mono">{x.Correct_Answer}</td>
              <td>{!x.Selected_Answer ? <span className="badge bg-slate-100 text-slate-500">Skipped</span> : x.isCorrect ? <span className="badge bg-emerald-50 text-emerald-700">Correct</span> : <span className="badge bg-rose-50 text-rose-700">Wrong</span>}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </div>
    </div>
  );
}

function Breakdown({ title, data }) {
  const rows = Object.entries(data);
  return (
    <div>
      <h3 className="mb-2 font-bold text-navy-900">{title}</h3>
      <div className="space-y-2">
        {rows.map(([name, b]) => (
          <div key={name}>
            <div className="flex justify-between text-xs"><span className="truncate pr-2 text-slate-600">{name}</span><span className="font-semibold text-navy-900">{b.correct}/{b.total} · {b.percent}%</span></div>
            <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-gradient-to-r from-brand-600 to-sky-400" style={{ width: `${b.percent}%` }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
