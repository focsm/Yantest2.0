import { useEffect, useState } from 'react';

const DISPLAY = ['A', 'B', 'C', 'D'];
const CODE_TYPES = ['Code Based', 'SQL Based'];

/** Splits "prompt\n\ncode" so code-based questions show the snippet in a code block. */
function splitPrompt(q) {
  const text = q.Question_Text || '';
  if (!CODE_TYPES.includes(q.Question_Type)) return { prompt: text, code: '' };
  const i = text.indexOf('\n\n');
  if (i === -1) return { prompt: text, code: '' };
  return { prompt: text.slice(0, i), code: text.slice(i + 2) };
}

export default function QuestionView({ q, number, total, response, onAnswer, disabled }) {
  const { prompt, code } = splitPrompt(q);
  const selected = String(response?.Selected_Answer || '');
  const multi = q.Question_Type === 'Multiple Select';
  const selectedSet = new Set(selected.split(',').filter(Boolean));
  const monoOptions = q.Question_Type === 'SQL Based' || q.Question_Type === 'Code Based';

  const choose = (orig) => {
    if (disabled) return;
    if (multi) {
      const next = new Set(selectedSet);
      next.has(orig) ? next.delete(orig) : next.add(orig);
      onAnswer([...next].sort().join(','));
    } else onAnswer(orig);
  };

  return (
    <div className="no-select animate-fade-up" key={q.Question_ID}>
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
        <span className="rounded-full bg-navy-900 px-3 py-1 text-white">Question {number} of {total}</span>
        <span className="rounded-full bg-sky-50 px-3 py-1 text-brand-700">{q.Section === 'A' ? 'Section A · Aptitude' : 'Section B · Technical'}</span>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">{q.Question_Type}</span>
        {multi && <span className="rounded-full bg-amber-50 px-3 py-1 text-amber-700">Select all that apply</span>}
      </div>
      <h2 className="mt-5 whitespace-pre-wrap text-lg font-semibold leading-relaxed text-navy-900 sm:text-xl">{prompt}</h2>
      {code && <pre className="mt-4 overflow-x-auto rounded-xl bg-[#0B1020] p-4 font-mono text-[13px] leading-relaxed text-sky-100">{code}</pre>}

      {q.Question_Type === 'Fill in the Blank' ? (
        <FillBlank key={q.Question_ID} value={selected} onChange={onAnswer} disabled={disabled} />
      ) : (
        <div className="mt-6 space-y-3" role={multi ? 'group' : 'radiogroup'}>
          {q.Option_Order.map((orig, i) => {
            const isOn = multi ? selectedSet.has(orig) : selected === orig;
            return (
              <button key={orig} type="button" role={multi ? 'checkbox' : 'radio'} aria-checked={isOn} disabled={disabled}
                onClick={() => choose(orig)}
                className={`flex w-full items-start gap-4 rounded-2xl border-2 px-4 py-3.5 text-left transition ${isOn ? 'border-brand-600 bg-brand-600/5 shadow-sm' : 'border-slate-200 bg-white hover:border-navy-200 hover:bg-slate-50'}`}>
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center ${multi ? 'rounded-lg' : 'rounded-full'} text-sm font-bold ${isOn ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{DISPLAY[i]}</span>
                <span className={`pt-1 text-[15px] leading-relaxed text-slate-800 ${monoOptions ? 'font-mono text-[13px]' : ''}`}>{q['Option_' + orig]}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FillBlank({ value, onChange, disabled }) {
  const [text, setText] = useState(value);
  useEffect(() => { setText(value); }, [value]);
  useEffect(() => {
    if (text === value) return undefined;
    const t = setTimeout(() => onChange(text.trim()), 700);
    return () => clearTimeout(t);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="mt-6">
      <label className="label" htmlFor="fib">Your answer</label>
      <input id="fib" className="input py-3 text-base" autoComplete="off" spellCheck={false} maxLength={300} disabled={disabled}
        value={text} onChange={(e) => setText(e.target.value)} onBlur={() => text !== value && onChange(text.trim())} placeholder="Type your answer" />
      <p className="mt-2 text-xs text-slate-500">Saved automatically when you stop typing.</p>
    </div>
  );
}
