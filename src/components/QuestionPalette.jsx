const isAnswered = (r) => !!(r && String(r.Selected_Answer || '') !== '');
const isReview = (r) => r && (r.Answer_Status === 'MARKED_FOR_REVIEW' || r.Answer_Status === 'ANSWERED_MARKED_FOR_REVIEW');

export function paletteCounts(questions, responses) {
  let answered = 0, review = 0;
  questions.forEach((q) => { const r = responses[q.Question_ID]; if (isAnswered(r)) answered++; if (isReview(r)) review++; });
  return { answered, review, unanswered: questions.length - answered, total: questions.length };
}

export default function QuestionPalette({ questions, responses, current, onJump }) {
  const sections = [
    { key: 'A', title: 'Section A · Aptitude & Reasoning' },
    { key: 'B', title: 'Section B · Technical' }
  ];
  return (
    <div className="space-y-5">
      {sections.map((s) => {
        const items = questions.map((q, i) => ({ q, i })).filter((x) => x.q.Section === s.key);
        if (!items.length) return null;
        return (
          <div key={s.key}>
            <div className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">{s.title}</div>
            <div className="grid grid-cols-6 gap-2 sm:grid-cols-8 lg:grid-cols-5 xl:grid-cols-6">
              {items.map(({ q, i }) => {
                const r = responses[q.Question_ID];
                const answered = isAnswered(r);
                const review = isReview(r);
                let cls = 'border-slate-300 bg-white text-slate-600';
                if (answered) cls = 'border-emerald-500 bg-emerald-500 text-white';
                if (review) cls = 'border-violet-500 bg-violet-500 text-white';
                return (
                  <button key={q.Question_ID} onClick={() => onJump(i)} aria-label={`Question ${i + 1}${answered ? ', answered' : ''}${review ? ', marked for review' : ''}`}
                    className={`relative flex h-9 items-center justify-center rounded-lg border text-xs font-bold transition hover:scale-105 ${cls} ${current === i ? 'ring-2 ring-navy-900 ring-offset-2' : ''}`}>
                    {i + 1}
                    {answered && review && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      <div className="grid grid-cols-2 gap-2 border-t border-slate-200 pt-4 text-xs text-slate-600">
        <Legend cls="bg-emerald-500" label="Answered" />
        <Legend cls="border border-slate-300 bg-white" label="Not answered" />
        <Legend cls="bg-violet-500" label="Marked for review" />
        <Legend cls="bg-violet-500 ring-2 ring-emerald-400" label="Answered + review" />
      </div>
    </div>
  );
}

function Legend({ cls, label }) {
  return <div className="flex items-center gap-2"><span className={`h-3.5 w-3.5 rounded ${cls}`} />{label}</div>;
}
