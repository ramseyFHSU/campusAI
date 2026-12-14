import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { AUTH_EXPIRED_EVENT, TOKEN_KEY } from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore the session on first load.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((response) => setUser(response.data))
      .catch(() => setUser(null)) // an invalid token is cleared by the axios interceptor
      .finally(() => setLoading(false));
  }, []);

  // Sign out in the UI when the server rejects the session, and keep
  // several open tabs in step with each other.
  useEffect(() => {
    const signOut = () => setUser(null);
    const onStorage = (event) => {
      if (event.key === TOKEN_KEY && !event.newValue) setUser(null);
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, signOut);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(AUTH_EXPIRED_EVENT, signOut);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const startSession = useCallback(({ token, user: account }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(account);
    return account;
  }, []);

  const login = useCallback(
    async (email, password) => startSession((await api.post('/auth/login', { email, password })).data),
    [startSession],
  );

  const register = useCallback(
    async (name, email, password) => startSession((await api.post('/auth/register', { name, email, password })).data),
    [startSession],
  );

  // Signing out reloads the app at the home page. A full reload guarantees
  // nothing from the session (admin lists, drafts) is left in memory, and it
  // avoids the protected-route guard redirecting to the sign-in page first.
  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    window.location.assign('/');
  }, []);

  /** After a password change the server issues a replacement token. */
  const replaceToken = useCallback((token) => localStorage.setItem(TOKEN_KEY, token), []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, updateUser: setUser, replaceToken }),
    [user, loading, login, register, logout, replaceToken],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
