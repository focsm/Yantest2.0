import { LogoPanel } from '../components/Brand.jsx';

export default function AuthLayout({ children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-black lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-brand-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-48 -left-32 h-[26rem] w-[26rem] rounded-full bg-sky-400/15 blur-3xl" />
        <LogoPanel className="relative w-full max-w-xl" />
        <div className="relative max-w-lg text-slate-300">
          <h2 className="text-3xl font-extrabold leading-tight text-white">IT Skill Assessment</h2>
          <p className="mt-3 text-base leading-relaxed">
            Aptitude &amp; reasoning plus a technical assessment in your chosen domain — from software development and
            data analytics to cloud, cybersecurity and generative AI.
          </p>
          <ul className="mt-6 space-y-2 text-sm">
            {['Secure Google sign-in', 'Server-timed, auto-saved answers', 'Results reviewed privately by Yantrix'].map((t) => (
              <li key={t} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-sky-400" />{t}</li>
            ))}
          </ul>
        </div>
      </aside>
      <main className="flex flex-col">
        <div className="bg-black px-4 py-3 lg:hidden"><LogoPanel className="mx-auto h-24 max-w-sm" /></div>
        <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
          <div className="w-full max-w-md animate-fade-up">{children}</div>
        </div>
        <footer className="px-6 pb-6 text-center text-xs text-slate-400">© {new Date().getFullYear()} Yantrix Technologies · CODE • CREATE • CONQUER</footer>
      </main>
    </div>
  );
}
