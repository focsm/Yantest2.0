import { useEffect, useRef } from 'react';

/**
 * Detects the participant leaving the test: switching tabs, minimising the browser,
 * or moving focus to another window/application.
 *  - visibilitychange → hidden: immediate violation.
 *  - window blur: violation if focus has not returned within `blurGraceMs`
 *    (filters out sub-second focus glitches from the browser itself).
 * Also blocks copy / cut / paste / context menu / common shortcuts while enabled.
 *
 * Limitation (documented in the README): this runs in the browser. It cannot see a
 * second device, and a determined user can disable JavaScript. The server records
 * and enforces what the browser reports.
 */
export function useExamGuard({ enabled, onViolation, onBlocked, blurGraceMs = 1200, armDelayMs = 1500 }) {
  const fired = useRef(false);
  const cb = useRef(onViolation);
  const blockedCb = useRef(onBlocked);
  cb.current = onViolation;
  blockedCb.current = onBlocked;

  useEffect(() => {
    if (!enabled) return undefined;
    fired.current = false;
    let armed = false;
    let blurTimer = null;
    const armTimer = setTimeout(() => { armed = true; }, armDelayMs);

    const violate = (kind) => {
      if (!armed || fired.current) return;
      fired.current = true;
      cb.current?.(kind);
    };
    const onVisibility = () => { if (document.visibilityState === 'hidden') violate('TAB_HIDDEN'); };
    const onBlur = () => {
      clearTimeout(blurTimer);
      blurTimer = setTimeout(() => { if (!document.hasFocus()) violate('WINDOW_BLUR'); }, blurGraceMs);
    };
    const onFocus = () => clearTimeout(blurTimer);
    const block = (e) => { e.preventDefault(); blockedCb.current?.(e.type); };
    const onKey = (e) => {
      const k = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      if ((mod && ['c', 'x', 'v', 'p', 's', 'u', 'a'].includes(k)) || k === 'f12' || (mod && e.shiftKey && ['i', 'j', 'c'].includes(k))) {
        e.preventDefault();
        blockedCb.current?.('shortcut');
      }
      if (k === 'f5' || (mod && k === 'r')) { e.preventDefault(); blockedCb.current?.('reload'); }
    };
    const onBeforeUnload = (e) => { e.preventDefault(); e.returnValue = ''; };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    ['copy', 'cut', 'paste', 'contextmenu', 'dragstart'].forEach((t) => document.addEventListener(t, block));
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      clearTimeout(armTimer);
      clearTimeout(blurTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      ['copy', 'cut', 'paste', 'contextmenu', 'dragstart'].forEach((t) => document.removeEventListener(t, block));
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [enabled, blurGraceMs, armDelayMs]);

  return { disarm: () => { fired.current = true; } };
}
