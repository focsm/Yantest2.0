import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../services/api.js';

/** Loads `action` with `payload` and re-loads when deps change. */
export function useApi(action, payload, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const payloadRef = useRef(payload);
  payloadRef.current = payload;

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api(action, payloadRef.current || {}));
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [action, ...deps]);

  useEffect(() => { reload(); }, [reload]);
  return { data, error, loading, reload, setData };
}
