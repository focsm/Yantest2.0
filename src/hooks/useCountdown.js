import { useEffect, useRef, useState } from 'react';

/**
 * Countdown anchored to the server's remainingSeconds using the monotonic clock
 * (performance.now), so changing the device clock does not change the timer.
 * Call sync(remainingSeconds) whenever the server reports a fresh value.
 */
export function useCountdown(onExpire) {
  const deadline = useRef(null);
  const [remaining, setRemaining] = useState(null);
  const expired = useRef(false);
  const cb = useRef(onExpire);
  cb.current = onExpire;

  useEffect(() => {
    const id = setInterval(() => {
      if (deadline.current == null) return;
      const left = Math.max(0, Math.round((deadline.current - performance.now()) / 1000));
      setRemaining(left);
      if (left === 0 && !expired.current) {
        expired.current = true;
        cb.current?.();
      }
    }, 500);
    return () => clearInterval(id);
  }, []);

  const sync = (seconds) => {
    deadline.current = performance.now() + Math.max(0, seconds) * 1000;
    setRemaining(Math.max(0, seconds));
  };
  return { remaining, sync };
}
