import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('superadmin_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('superadmin_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => {
        if (res.data.user?.role !== 'superadmin') {
          throw new Error('Superadmin access required');
        }
        setUser(res.data.user);
        localStorage.setItem('superadmin_user', JSON.stringify(res.data.user));
      })
      .catch(() => {
        localStorage.removeItem('superadmin_token');
        localStorage.removeItem('superadmin_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    if (res.data.user?.role !== 'superadmin') {
      throw new Error('This login is only for Platform Superadmins.');
    }
    localStorage.setItem('superadmin_token', res.data.token);
    localStorage.setItem('superadmin_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  }

  function logout() {
    localStorage.removeItem('superadmin_token');
    localStorage.removeItem('superadmin_user');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
