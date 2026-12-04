import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BrandMark } from '../../components/Brand.jsx';
import Icon from '../../components/Icon.jsx';
import Modal from '../../components/Modal.jsx';
import QuestionPalette, { paletteCounts } from '../../components/QuestionPalette.jsx';
import QuestionView from '../../components/QuestionView.jsx';
import { useToast } from '../../components/Toast.jsx';
import { ErrorBox, PageLoader, Spinner } from '../../components/ui.jsx';
import { useCountdown } from '../../hooks/useCountdown.js';
import { useExamGuard } from '../../hooks/useExamGuard.js';
import { api } from '../../services/api.js';
import { formatClock } from '../../utils/format.js';

const REVIEW = ['MARKED_FOR_REVIEW', 'ANSWERED_MARKED_FOR_REVIEW'];

export default function Exam() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [paper, setPaper] = useState(null);
  const [responses, setResponses] = useState({});
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState('loading'); // loading | active | submitting | done | error
  const [loadError, setLoadError] = useState(null);
  const [pending, setPending] = useState(0);
  const [saveError, setSaveError] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const chain = useRef(Promise.resolve());
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const finish = useCallback((receipt) => {
    setPhase('done');
    navigate('/submitted', { replace: true, state: receipt });
  }, [navigate]);

  const handleTerminal = useCallback((err) => {
    if (err?.code === 'ALREADY_SUBMITTED' || err?.code === 'TIME_UP') {
      finish({ message: undefined, notice: err.code === 'TIME_UP' ? err.message : '' });
      return true;
    }
    return false;
  }, [finish]);

  // ---- submission ---------------------------------------------------------
  const submit = useCallback(async (reason) => {
    if (phaseRef.current === 'submitting' || phaseRef.current === 'done') return;
    setPhase('submitting');
    phaseRef.current = 'submitting';
    try {
      // Tab switch: submit right away (keepalive survives the page being hidden).
      if (reason !== 'TAB_SWITCH') await chain.current.catch(() => {});
      const receipt = await api('submitAssessment', { Attempt_ID: attemptId, reason }, { retries: 3, keepalive: reason === 'TAB_SWITCH' });
      finish(receipt);
    } catch (err) {
      if (handleTerminal(err)) return;
      if (reason === 'TAB_SWITCH') {
        // Network failed while hidden: still end the test locally; the server sweeper closes it at the deadline.
        finish({ malpractice: true });
        return;
      }
      setPhase('active');
      toast(err.message, 'error');
    }
  }, [attemptId, finish, handleTerminal, toast]);

  const { remaining, sync } = useCountdown(() => submit('TIME_UP'));

  // ---- load paper ---------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    api('getQuestions', { Attempt_ID: attemptId }, { retries: 2 })
      .then((data) => {
        if (cancelled) return;
        setPaper(data);
        setResponses(data.responses || {});
        sync(data.attempt.remainingSeconds);
        const firstUnanswered = data.questions.findIndex((q) => !String(data.responses?.[q.Question_ID]?.Selected_Answer || ''));
        setIdx(firstUnanswered > 0 ? firstUnanswered : 0);
        setPhase('active');
      })
      .catch((err) => { if (!cancelled && !handleTerminal(err)) { setLoadError(err); setPhase('error'); } });
    return () => { cancelled = true; };
  }, [attemptId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- resync with the server clock every 60s -----------------------------
  useEffect(() => {
    if (phase !== 'active') return undefined;
    const id = setInterval(async () => {
      try {
        const s = await api('getAttemptStatus', { Attempt_ID: attemptId });
        if (s.Attempt_Status !== 'IN_PROGRESS') finish({});
        else sync(s.remainingSeconds);
      } catch (err) { handleTerminal(err); }
    }, 60000);
    return () => clearInterval(id);
  }, [phase, attemptId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- tab-switch / focus-loss guard --------------------------------------
  useExamGuard({
    enabled: phase === 'active',
    onViolation: () => submit('TAB_SWITCH'),
    onBlocked: (kind) => toast(kind === 'reload' ? 'Reloading is disabled during the test.' : 'Copy, paste and shortcuts are disabled during the test.', 'warn')
  });

  // ---- autosave (serialised so answers arrive in order) -------------------
  const persist = useCallback((action, payload) => {
    setPending((n) => n + 1);
    chain.current = chain.current
      .then(() => api(action, { Attempt_ID: attemptId, ...payload }, { retries: 3 }))
      .then((r) => { setSaveError(false); if (typeof r?.remainingSeconds === 'number') sync(r.remainingSeconds); })
      .catch((err) => { if (!handleTerminal(err)) { setSaveError(true); toast(err.message, 'error'); } })
      .finally(() => setPending((n) => n - 1));
    return chain.current;
  }, [attemptId, handleTerminal, toast]); // eslint-disable-line react-hooks/exhaustive-deps

  const questions = paper?.questions || [];
  const q = questions[idx];
  const resp = q ? responses[q.Question_ID] : null;

  const setLocal = (qid, patch) => setResponses((prev) => ({ ...prev, [qid]: { ...(prev[qid] || {}), ...patch } }));

  const answer = (value) => {
    const review = REVIEW.includes(resp?.Answer_Status);
    const status = value ? (review ? 'ANSWERED_MARKED_FOR_REVIEW' : 'ANSWERED') : (review ? 'MARKED_FOR_REVIEW' : 'NOT_ANSWERED');
    setLocal(q.Question_ID, { Selected_Answer: value, Answer_Status: status });
    persist('saveResponse', { Question_ID: q.Question_ID, Selected_Answer: value });
  };

  const toggleReview = () => {
    const on = !REVIEW.includes(resp?.Answer_Status);
    const answered = !!String(resp?.Selected_Answer || '');
    const status = on ? (answered ? 'ANSWERED_MARKED_FOR_REVIEW' : 'MARKED_FOR_REVIEW') : (answered ? 'ANSWERED' : 'NOT_ANSWERED');
    setLocal(q.Question_ID, { Answer_Status: status });
    persist('markForReview', { Question_ID: q.Question_ID, Mark_For_Review: on });
    if (on && idx < questions.length - 1) setIdx(idx + 1);
  };

  const clear = () => {
    setLocal(q.Question_ID, { Selected_Answer: '', Answer_Status: 'NOT_ANSWERED' });
    persist('clearResponse', { Question_ID: q.Question_ID });
  };

  const counts = useMemo(() => paletteCounts(questions, responses), [questions, responses]);
  const sectionStart = (s) => questions.findIndex((x) => x.Section === s);

  if (phase === 'loading') return <div className="min-h-screen bg-white"><PageLoader label="Loading your question paper…" /></div>;
  if (phase === 'error') return <div className="mx-auto max-w-xl p-6"><ErrorBox error={loadError} onRetry={() => window.location.reload()} /></div>;
  if (!q) return null;

  const lowTime = remaining != null && remaining <= 300;
  const saveLabel = pending > 0 ? 'Saving…' : saveError ? 'Not saved — retrying on next change' : 'All answers saved';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70" onCopy={(e) => e.preventDefault()}>
      <header className="sticky top-0 z-30 bg-black text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="hidden sm:block"><BrandMark subtitle="SKILL ASSESSMENT" /></div>
          <div className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-200 sm:text-center">{paper.Assessment_Name}</div>
          <div className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-base font-bold tabular-nums ${lowTime ? 'animate-pulse bg-rose-600' : 'bg-white/10'}`} aria-live="polite" aria-label="Time remaining">
            <Icon name="clock" className="h-4 w-4" />{remaining == null ? '--:--' : formatClock(remaining)}
          </div>
          <button className="btn bg-gradient-to-r from-brand-600 to-sky-500 px-4 py-2 text-white" onClick={() => setConfirmOpen(true)} disabled={phase !== 'active'}>Submit</button>
        </div>
        <div className="h-1 w-full bg-white/10"><div className="h-1 bg-gradient-to-r from-brand-600 to-sky-400 transition-all" style={{ width: `${(counts.answered / counts.total) * 100}%` }} /></div>
      </header>

      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_320px]">
        <section className="min-w-0">
          <div className="mb-4 flex gap-2 overflow-x-auto rounded-2xl bg-white p-1.5 shadow-card">
            {['A', 'B'].map((s) => {
              const start = sectionStart(s);
              if (start === -1) return null;
              const inSection = questions.filter((x) => x.Section === s);
              const done = inSection.filter((x) => String(responses[x.Question_ID]?.Selected_Answer || '')).length;
              const active = q.Section === s;
              return (
                <button key={s} onClick={() => setIdx(start)} className={`flex-1 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition ${active ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
                  {s === 'A' ? 'Section A · Aptitude' : 'Section B · Technical'} <span className={`ml-1 text-xs ${active ? 'text-sky-300' : 'text-slate-400'}`}>{done}/{inSection.length}</span>
                </button>
              );
            })}
          </div>

          <div className="card p-5 sm:p-8">
            <QuestionView q={q} number={idx + 1} total={questions.length} response={resp} onAnswer={answer} disabled={phase !== 'active'} />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <button className="btn-outline" disabled={idx === 0} onClick={() => setIdx(idx - 1)}><Icon name="arrowLeft" className="h-4 w-4" />Previous</button>
              <button className="btn-ghost" onClick={clear} disabled={!String(resp?.Selected_Answer || '')}>Clear</button>
            </div>
            <div className="flex gap-2">
              <button className={`btn border ${REVIEW.includes(resp?.Answer_Status) ? 'border-violet-500 bg-violet-500 text-white' : 'border-violet-300 bg-white text-violet-700 hover:bg-violet-50'}`} onClick={toggleReview}>
                <Icon name="flag" className="h-4 w-4" />{REVIEW.includes(resp?.Answer_Status) ? 'Unmark review' : 'Mark for review'}
              </button>
              {idx < questions.length - 1
                ? <button className="btn-primary" onClick={() => setIdx(idx + 1)}>Save &amp; next<Icon name="arrowRight" className="h-4 w-4" /></button>
                : <button className="btn-blue" onClick={() => setConfirmOpen(true)}>Review &amp; submit</button>}
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
            {pending > 0 ? <Spinner className="h-3 w-3" /> : <Icon name="check" className={`h-4 w-4 ${saveError ? 'text-rose-500' : 'text-emerald-500'}`} />}{saveLabel}
          </div>
          <button className="btn-outline mt-4 w-full lg:hidden" onClick={() => setPaletteOpen(true)}><Icon name="dashboard" className="h-4 w-4" />Question palette ({counts.answered}/{counts.total} answered)</button>
        </section>

        <aside className="hidden lg:block">
          <div className="card sticky top-24 p-5">
            <div className="mb-4 grid grid-cols-3 gap-2 text-center">
              <Count label="Answered" value={counts.answered} cls="text-emerald-600" />
              <Count label="Pending" value={counts.unanswered} cls="text-slate-700" />
              <Count label="Review" value={counts.review} cls="text-violet-600" />
            </div>
            <QuestionPalette questions={questions} responses={responses} current={idx} onJump={setIdx} />
          </div>
        </aside>
      </div>

      <Modal open={paletteOpen} title="Question palette" onClose={() => setPaletteOpen(false)}>
        <QuestionPalette questions={questions} responses={responses} current={idx} onJump={(i) => { setIdx(i); setPaletteOpen(false); }} />
      </Modal>

      <Modal open={confirmOpen} title="Submit assessment?" onClose={phase === 'active' ? () => setConfirmOpen(false) : undefined} size="sm"
        footer={<>
          <button className="btn-outline" onClick={() => setConfirmOpen(false)} disabled={phase !== 'active'}>Keep working</button>
          <button className="btn-primary" onClick={() => submit('MANUAL')} disabled={phase !== 'active'}>{phase === 'submitting' && <Spinner className="h-4 w-4" />}Submit now</button>
        </>}>
        <div className="grid grid-cols-3 gap-2 text-center">
          <Count label="Answered" value={counts.answered} cls="text-emerald-600" />
          <Count label="Unanswered" value={counts.unanswered} cls="text-rose-600" />
          <Count label="For review" value={counts.review} cls="text-violet-600" />
        </div>
        {counts.unanswered > 0 && (
          <button className="mt-4 w-full rounded-xl bg-amber-50 px-4 py-3 text-left text-sm text-amber-800 hover:bg-amber-100"
            onClick={() => { setIdx(questions.findIndex((x) => !String(responses[x.Question_ID]?.Selected_Answer || ''))); setConfirmOpen(false); }}>
            You have {counts.unanswered} unanswered question(s). <span className="font-semibold underline">Go to the first one</span>
          </button>
        )}
        <p className="mt-4 text-sm text-slate-600">After submitting you cannot change your answers. Results are not shown to participants.</p>
      </Modal>
    </div>
  );
}

function Count({ label, value, cls }) {
  return (
    <div className="rounded-xl bg-slate-50 p-2.5">
      <div className={`text-xl font-extrabold ${cls}`}>{value}</div>
      <div className="text-[11px] font-semibold uppercase text-slate-500">{label}</div>
    </div>
  );
}
