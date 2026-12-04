import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('cc_token') || sessionStorage.getItem('cc_token');
    if (!token) {
      setLoading(false);
      return;
    }
    if (!localStorage.getItem('cc_token') && sessionStorage.getItem('cc_token')) {
      localStorage.setItem('cc_token', sessionStorage.getItem('cc_token'));
    }
    api('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => {
        localStorage.removeItem('cc_token');
        sessionStorage.removeItem('cc_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password, expectedRole, rememberMe = true) => {
    const data = await api('/auth/login', {
      method: 'POST',
      body: { email, password, expectedRole, rememberMe },
    });
    localStorage.setItem('cc_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await api('/auth/register', {
      method: 'POST',
      body: payload,
    });
    localStorage.setItem('cc_token', data.token);
    setUser(data.user);
    return data;
  };

  const googleLogin = async (payload = {}) => {
    const start = await api('/auth/google/start');
    if (start.configured && start.url) {
      window.location.href = start.url;
      return null;
    }
    const data = await api('/auth/google', {
      method: 'POST',
      body: payload,
    });
    localStorage.setItem('cc_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const verifyEmail = async (token) => {
    const data = await api('/auth/verify-email', {
      method: 'POST',
      body: { token },
    });
    if (data.user) setUser(data.user);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('cc_token');
    sessionStorage.removeItem('cc_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, googleLogin, verifyEmail, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
