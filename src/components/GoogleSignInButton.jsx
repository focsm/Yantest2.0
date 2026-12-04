import { useEffect, useRef, useState } from 'react';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

/** Renders the official Google Identity Services button and returns the ID token (credential). */
export default function GoogleSignInButton({ onCredential, disabled }) {
  const ref = useRef(null);
  const [error, setError] = useState('');
  const cb = useRef(onCredential);
  cb.current = onCredential;

  useEffect(() => {
    if (!CLIENT_ID) return undefined;
    let cancelled = false;
    const render = () => {
      if (cancelled || !window.google?.accounts?.id || !ref.current) return;
      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: (resp) => cb.current(resp.credential),
        ux_mode: 'popup',
        auto_select: false,
        itp_support: true
      });
      window.google.accounts.id.renderButton(ref.current, { theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', width: 300 });
    };
    if (window.google?.accounts?.id) render();
    else {
      let script = document.querySelector('script[data-gis]');
      if (!script) {
        script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.dataset.gis = '1';
        document.head.appendChild(script);
      }
      script.addEventListener('load', render);
      script.addEventListener('error', () => setError('Could not load Google Sign-In. Check your connection or ad blocker.'));
    }
    return () => { cancelled = true; };
  }, []);

  if (!CLIENT_ID) return <p className="text-center text-sm text-amber-700">Google Sign-In is not configured (VITE_GOOGLE_CLIENT_ID).</p>;
  return (
    <div className={disabled ? 'pointer-events-none opacity-60' : ''}>
      <div ref={ref} className="flex min-h-[44px] justify-center" />
      {error && <p className="mt-2 text-center text-sm text-rose-600">{error}</p>}
    </div>
  );
}
