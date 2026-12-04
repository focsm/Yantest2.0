import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import Modal from '../../components/Modal.jsx';
import { useToast } from '../../components/Toast.jsx';
import { EmptyState, ErrorBox, Field, PageHeader, PageLoader, Pagination, SearchInput, StatusBadge } from '../../components/ui.jsx';
import { useApi } from '../../hooks/useApi.js';
import { api } from '../../services/api.js';
import { DIFFICULTIES, QUESTION_TYPES } from '../../utils/constants.js';
import { downloadCsv, parseCsv } from '../../utils/csv.js';

const TEMPLATE = 'Domain_ID,Topic_Name,Question_Type,Difficulty,Question_Text,Option_A,Option_B,Option_C,Option_D,Correct_Answer,Explanation\r\nDOM-SD,Data Structures,MCQ,Easy,Which structure is FIFO?,Stack,Queue,Tree,Graph,B,Queue is first-in first-out\r\n';

export default function Questions() {
  const toast = useToast();
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({ Domain_ID: params.get('domain') || '', Topic_ID: '', Difficulty: '', Question_Type: '', search: '', page: 1 });
  const { data, error, loading, reload } = useApi('adminGetQuestions', { ...filters, pageSize: 15 }, [JSON.stringify(filters)]);
  const { data: domains } = useApi('getDomains');
  const { data: topics } = useApi('getTopics', { Domain_ID: '' });
  const [editing, setEditing] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const fileRef = useRef(null);
  const setF = (k) => (v) => setFilters({ ...filters, [k]: v, page: 1, ...(k === 'Domain_ID' ? { Topic_ID: '' } : {}) });
  const topicName = (id) => topics?.find((t) => t.Topic_ID === id)?.Topic_Name || '—';
  const domainName = (id) => domains?.find((d) => d.Domain_ID === id)?.Domain_Name || id;

  const save = async () => {
    try {
      await api(editing.Question_ID ? 'updateQuestion' : 'addQuestion', editing, { retries: 0 });
      toast('Question saved', 'success'); setEditing(null); reload();
    } catch (e) { toast(e.message, 'error'); }
  };
  const remove = async (q) => {
    if (!window.confirm('Delete this question? Questions already used in attempts are deactivated instead.')) return;
    try { const r = await api('deleteQuestion', { Question_ID: q.Question_ID }); toast(`Question ${r.mode}`, 'success'); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  const exportCsv = async () => {
    try { const r = await api('exportQuestions', { Domain_ID: filters.Domain_ID }); downloadCsv(r.filename, r.csv); } catch (e) { toast(e.message, 'error'); }
  };
  const runImport = async (file) => {
    try {
      const rows = parseCsv(await file.text());
      if (!rows.length) throw new Error('The file has no data rows');
      const r = await api('importQuestions', { questions: rows }, { retries: 0 });
      setImportResult(r); reload();
    } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <div>
      <PageHeader title="Question bank" subtitle="Correct answers and explanations are visible only here, never to participants."
        actions={<>
          <button className="btn-outline" onClick={() => { setImportResult(null); setImportOpen(true); }}><Icon name="upload" className="h-4 w-4" />Import CSV</button>
          <button className="btn-outline" onClick={exportCsv}><Icon name="download" className="h-4 w-4" />Export CSV</button>
          <button className="btn-primary" onClick={() => setEditing({ Domain_ID: filters.Domain_ID || 'DOM-SD', Topic_ID: '', Question_Type: 'MCQ', Difficulty: 'Easy', Question_Text: '', Option_A: '', Option_B: '', Option_C: '', Option_D: '', Correct_Answer: '', Explanation: '', Status: 'Active' })}><Icon name="plus" className="h-4 w-4" />Add question</button>
        </>} />
      <div className="mb-4 grid gap-3 md:grid-cols-3 xl:grid-cols-5">
        <SearchInput value={filters.search} onChange={setF('search')} placeholder="Search question text…" />
        <select className="input" value={filters.Domain_ID} onChange={(e) => setF('Domain_ID')(e.target.value)}><option value="">All domains</option>{domains?.map((d) => <option key={d.Domain_ID} value={d.Domain_ID}>{d.Domain_Name}</option>)}</select>
        <select className="input" value={filters.Topic_ID} onChange={(e) => setF('Topic_ID')(e.target.value)} disabled={!filters.Domain_ID}><option value="">All topics</option>{topics?.filter((t) => t.Domain_ID === filters.Domain_ID).map((t) => <option key={t.Topic_ID} value={t.Topic_ID}>{t.Topic_Name}</option>)}</select>
        <select className="input" value={filters.Difficulty} onChange={(e) => setF('Difficulty')(e.target.value)}><option value="">All difficulties</option>{DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}</select>
        <select className="input" value={filters.Question_Type} onChange={(e) => setF('Question_Type')(e.target.value)}><option value="">All types</option>{QUESTION_TYPES.map((d) => <option key={d}>{d}</option>)}</select>
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading && !data ? <PageLoader /> : data?.items.length === 0 ? <EmptyState title="No questions match" /> : data && (
        <>
          <div className="space-y-3">
            {data.items.map((q) => (
              <div key={q.Question_ID} className="card p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono text-slate-400">{q.Question_ID}</span>
                  <span className="badge bg-slate-100 text-slate-600">{domainName(q.Domain_ID)}</span>
                  <span className="badge bg-slate-100 text-slate-600">{topicName(q.Topic_ID)}</span>
                  <span className="badge bg-sky-50 text-brand-700">{q.Question_Type}</span>
                  <StatusBadge value={q.Difficulty} />
                  {q.Status !== 'Active' && <StatusBadge value={q.Status} />}
                  <div className="ml-auto">
                    <button className="btn-ghost p-2" onClick={() => setEditing({ ...q })} aria-label="Edit"><Icon name="edit" className="h-4 w-4" /></button>
                    <button className="btn-ghost p-2 text-rose-600" onClick={() => remove(q)} aria-label="Delete"><Icon name="trash" className="h-4 w-4" /></button>
                  </div>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm font-medium text-navy-900">{q.Question_Text}</p>
                {q.Question_Type !== 'Fill in the Blank' && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {['A', 'B', 'C', 'D'].filter((l) => q['Option_' + l] !== '').map((l) => {
                      const right = String(q.Correct_Answer).split(',').includes(l);
                      return <div key={l} className={`rounded-lg px-3 py-2 text-sm ${right ? 'bg-emerald-50 font-semibold text-emerald-800' : 'bg-slate-50 text-slate-600'}`}>{l}. {q['Option_' + l]}{right && ' ✓'}</div>;
                    })}
                  </div>
                )}
                {q.Question_Type === 'Fill in the Blank' && <div className="mt-2 text-sm text-emerald-700">Accepted answers: {String(q.Correct_Answer).split('|').join(', ')}</div>}
                {q.Explanation && <p className="mt-2 text-xs text-slate-500">Explanation: {q.Explanation}</p>}
              </div>
            ))}
          </div>
          <Pagination {...data} onPage={(p) => setFilters({ ...filters, page: p })} />
        </>
      )}

      <Modal open={!!editing} title={editing?.Question_ID ? 'Edit question' : 'Add question'} onClose={() => setEditing(null)} size="lg"
        footer={<><button className="btn-outline" onClick={() => setEditing(null)}>Cancel</button><button className="btn-primary" onClick={save}>Save question</button></>}>
        {editing && <QuestionForm q={editing} setQ={setEditing} domains={domains || []} topics={topics || []} />}
      </Modal>

      <Modal open={importOpen} title="Import questions from CSV" onClose={() => setImportOpen(false)}
        footer={<button className="btn-outline" onClick={() => setImportOpen(false)}>Close</button>}>
        <div className="space-y-4 text-sm text-slate-600">
          <p>Columns: <code className="rounded bg-slate-100 px-1">Domain_ID, Topic_Name (or Topic_ID), Question_Type, Difficulty, Question_Text, Option_A–D, Correct_Answer, Explanation</code>. Save Excel sheets as CSV (UTF-8). Each row is validated; invalid rows are reported and skipped.</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn-outline" onClick={() => downloadCsv('yantrix-question-template.csv', TEMPLATE)}><Icon name="download" className="h-4 w-4" />Download template</button>
            <button className="btn-primary" onClick={() => fileRef.current?.click()}><Icon name="upload" className="h-4 w-4" />Choose CSV file</button>
            <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => e.target.files[0] && runImport(e.target.files[0])} />
          </div>
          {importResult && (
            <div className="rounded-xl bg-slate-50 p-4">
              <div className="font-semibold text-navy-900">Imported {importResult.imported}, failed {importResult.failed}</div>
              {importResult.errors.map((er) => <div key={er.row} className="mt-1 text-xs text-rose-700">Row {er.row}: {er.error}</div>)}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

function QuestionForm({ q, setQ, domains, topics }) {
  const set = (k) => (e) => setQ({ ...q, [k]: e.target.value });
  const tf = q.Question_Type === 'True/False';
  const fib = q.Question_Type === 'Fill in the Blank';
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Domain"><select className="input" value={q.Domain_ID} onChange={(e) => setQ({ ...q, Domain_ID: e.target.value, Topic_ID: '' })}>{domains.map((d) => <option key={d.Domain_ID} value={d.Domain_ID}>{d.Domain_Name}</option>)}</select></Field>
      <Field label="Topic"><select className="input" value={q.Topic_ID} onChange={set('Topic_ID')}><option value="">—</option>{topics.filter((t) => t.Domain_ID === q.Domain_ID).map((t) => <option key={t.Topic_ID} value={t.Topic_ID}>{t.Topic_Name}</option>)}</select></Field>
      <Field label="Question type"><select className="input" value={q.Question_Type} onChange={set('Question_Type')}>{QUESTION_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
      <Field label="Difficulty"><select className="input" value={q.Difficulty} onChange={set('Difficulty')}>{DIFFICULTIES.map((t) => <option key={t}>{t}</option>)}</select></Field>
      <Field label="Question text" className="sm:col-span-2" hint="For code/SQL questions, put the snippet after a blank line; it is shown in a code block.">
        <textarea className="input min-h-[120px] font-mono text-[13px]" value={q.Question_Text} onChange={set('Question_Text')} /></Field>
      {!fib && !tf && ['A', 'B', 'C', 'D'].map((l) => (
        <Field key={l} label={`Option ${l}`}><input className="input" value={q['Option_' + l]} onChange={set('Option_' + l)} /></Field>
      ))}
      {tf && <p className="text-sm text-slate-500 sm:col-span-2">Options are fixed: A = True, B = False.</p>}
      <Field label="Correct answer" hint={fib ? 'Accepted answers separated by |  (case-insensitive)' : q.Question_Type === 'Multiple Select' ? 'Letters separated by commas, e.g. A,C' : 'One letter, e.g. B'}>
        <input className="input" value={q.Correct_Answer} onChange={set('Correct_Answer')} /></Field>
      <Field label="Status"><select className="input" value={q.Status} onChange={set('Status')}><option>Active</option><option>Inactive</option></select></Field>
      <Field label="Explanation (admin only)" className="sm:col-span-2"><textarea className="input" value={q.Explanation} onChange={set('Explanation')} /></Field>
    </div>
  );
}
