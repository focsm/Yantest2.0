import { Link, useLocation } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { SUBMISSION_MESSAGE } from '../../utils/constants.js';

export default function Submitted() {
  const { state } = useLocation();
  const malpractice = !!state?.malpractice;
  return (
    <div className="mx-auto flex max-w-xl animate-fade-up flex-col items-center py-10 text-center">
      {malpractice ? (
        <div className="w-full rounded-3xl border-2 border-rose-300 bg-rose-50 p-6 text-left" role="alert">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-rose-600 p-2.5 text-white"><Icon name="flag" /></div>
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.2em] text-rose-600">Copying detected</div>
              <h1 className="text-xl font-extrabold text-rose-900">Test submitted: tab switch detected</h1>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-rose-900">{state?.notice || 'Your test was submitted automatically because you switched tabs or left the test window. This has been recorded as a possible copying/malpractice event.'}</p>
        </div>
      ) : (
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60"><Icon name="check" className="h-10 w-10" /></div>
      )}
      <h2 className={`mt-8 text-2xl font-extrabold text-navy-900 ${malpractice ? 'text-xl' : ''}`}>Assessment submitted</h2>
      <p className="mt-3 text-base leading-relaxed text-slate-600">{state?.message || SUBMISSION_MESSAGE}</p>
      {!malpractice && state?.notice && <p className="mt-3 rounded-xl bg-amber-50 px-4 py-2 text-sm text-amber-800">{state.notice}</p>}
      <Link to="/dashboard" className="btn-primary mt-8">Back to dashboard</Link>
    </div>
  );
}
