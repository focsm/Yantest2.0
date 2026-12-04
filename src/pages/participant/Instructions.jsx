import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { ErrorBox, PageLoader, Spinner } from '../../components/ui.jsx';
import { useApi } from '../../hooks/useApi.js';
import { api } from '../../services/api.js';

export default function Instructions() {
  const { assignmentId } = useParams();
  const navigate = useNavigate();
  const { data, error, loading, reload } = useApi('getInstructions', { Assignment_ID: assignmentId }, [assignmentId]);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [startError, setStartError] = useState(null);

  const start = async () => {
    setBusy(true);
    setStartError(null);
    try {
      const attempt = await api('startAssessment', { Assignment_ID: assignmentId }, { retries: 0 });
      navigate(`/exam/${attempt.Attempt_ID}`, { replace: true });
    } catch (e) {
      setStartError(e);
      setBusy(false);
    }
  };

  if (loading) return <PageLoader />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  return (
    <div className="mx-auto max-w-3xl animate-fade-up">
      <Link to="/dashboard" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-navy-900"><Icon name="arrowLeft" className="h-4 w-4" />Back</Link>
      <div className="card overflow-hidden">
        <div className="bg-gradient-to-r from-navy-900 to-brand-700 px-6 py-6 text-white">
          <p className="text-xs font-semibold tracking-[0.2em] text-sky-300">ASSESSMENT INSTRUCTIONS</p>
          <h1 className="mt-1 text-2xl font-extrabold">{data.Assessment_Name}</h1>
          <p className="mt-1 text-sm text-slate-200">{data.Description}</p>
        </div>
        <div className="grid gap-3 border-b border-slate-200 p-6 sm:grid-cols-3">
          <Info label="Section A" value={`${data.Section_A_Question_Count} questions`} sub="Aptitude & Reasoning" />
          <Info label="Section B" value={`${data.Section_B_Question_Count} questions`} sub={data.Domain_Name || 'Technical'} />
          <Info label="Duration" value={`${data.Total_Duration} minutes`} sub="Server-timed" />
        </div>
        <div className="p-6">
          <h2 className="font-bold text-navy-900">Please read carefully</h2>
          <ol className="mt-3 space-y-3">
            {data.instructions.map((line, i) => (
              <li key={i} className="flex gap-3 text-sm leading-relaxed text-slate-700">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-50 text-xs font-bold text-navy-800">{i + 1}</span>{line}
              </li>
            ))}
          </ol>
          {data.tabSwitchAutoSubmit && (
            <div className="mt-6 flex gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <Icon name="warning" className="h-5 w-5 shrink-0" />
              <div><strong>Stay on the test page.</strong> Switching tabs, minimising the browser or opening another app will submit your test immediately and flag it for copying/malpractice. Close other apps and silence notifications before you start.</div>
            </div>
          )}
          <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 text-sm">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-navy-900" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>I have read the instructions and agree to attempt this assessment honestly, without outside help.</span>
          </label>
          {startError && <div className="mt-4"><ErrorBox error={startError} /></div>}
          <button className="btn-primary mt-6 w-full py-3 text-base" disabled={!agree || busy} onClick={start}>
            {busy ? <Spinner className="h-4 w-4" /> : <Icon name="clock" className="h-5 w-5" />}Start assessment
          </button>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value, sub }) {
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 font-bold text-navy-900">{value}</div>
      <div className="text-xs text-slate-500">{sub}</div>
    </div>
  );
}
