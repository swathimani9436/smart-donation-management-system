import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { loginUser, registerUser, getMe } from '../api/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('sdms_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [isLoading, setIsLoading] = useState(true);

  // On mount, if a token exists, refresh the user profile from the server
  // rather than trusting stale localStorage data indefinitely.
  useEffect(() => {
    const token = localStorage.getItem('sdms_token');
    if (!token) {
      setIsLoading(false);
      return;
    }
    getMe()
      .then(({ payload }) => {
        setUser(payload.user);
        localStorage.setItem('sdms_user', JSON.stringify(payload.user));
      })
      .catch(() => {
        localStorage.removeItem('sdms_token');
        localStorage.removeItem('sdms_user');
        setUser(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const login = useCallback(async (credentials) => {
    const { payload } = await loginUser(credentials);
    localStorage.setItem('sdms_token', payload.token);
    localStorage.setItem('sdms_user', JSON.stringify(payload.user));
    setUser(payload.user);
    return payload.user;
  }, []);

  const register = useCallback(async (data) => {
    const { payload } = await registerUser(data);
    localStorage.setItem('sdms_token', payload.token);
    localStorage.setItem('sdms_user', JSON.stringify(payload.user));
    setUser(payload.user);
    return payload.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('sdms_token');
    localStorage.removeItem('sdms_user');
    setUser(null);
  }, []);

  const updateLocalUser = useCallback((updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('sdms_user', JSON.stringify(updatedUser));
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, updateLocalUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
