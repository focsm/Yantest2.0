import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, onUnauthenticated, session } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState(() => session.get());
  const navigate = useNavigate();

  const signOutLocal = useCallback(() => {
    session.clear();
    setState(null);
  }, []);

  useEffect(() => onUnauthenticated(() => {
    signOutLocal();
    navigate('/login', { replace: true, state: { expired: true } });
  }), [navigate, signOutLocal]);

  const login = useCallback(async (credential) => {
    const data = await api('login', { credential }, { retries: 0 });
    const value = { token: data.token, expiresAt: data.expiresAt, user: data.user };
    session.set(value);
    setState(value);
    return data;
  }, []);

  const updateUser = useCallback((user) => {
    setState((prev) => {
      const next = { ...prev, user };
      session.set(next);
      return next;
    });
  }, []);

  const logout = useCallback(async () => {
    try { await api('logout', {}, { retries: 0 }); } catch { /* already expired */ }
    signOutLocal();
    navigate('/login', { replace: true });
  }, [navigate, signOutLocal]);

  const value = useMemo(() => ({ user: state?.user || null, token: state?.token || null, login, logout, updateUser }), [state, login, logout, updateUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
