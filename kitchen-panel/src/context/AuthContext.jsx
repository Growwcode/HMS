import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('kitchen_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [restaurant, setRestaurant] = useState(null);
  const [subscriptionBlocked, setSubscriptionBlocked] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const onBlocked = (e) => setSubscriptionBlocked(e.detail);
    window.addEventListener('subscription-blocked', onBlocked);
    return () => window.removeEventListener('subscription-blocked', onBlocked);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('kitchen_token');
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get('/auth/me')
      .then((res) => {
        if (!['kitchen', 'manager', 'owner'].includes(res.data.user?.role)) {
          throw new Error('Kitchen access required');
        }
        setUser(res.data.user);
        setRestaurant(res.data.restaurant);
        localStorage.setItem('kitchen_user', JSON.stringify(res.data.user));
      })
      .catch(() => {
        localStorage.removeItem('kitchen_token');
        localStorage.removeItem('kitchen_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    if (!['kitchen', 'manager', 'owner'].includes(res.data.user?.role)) {
      throw new Error('Please sign in with a Kitchen, Manager, or Owner account.');
    }
    localStorage.setItem('kitchen_token', res.data.token);
    localStorage.setItem('kitchen_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    setRestaurant(res.data.restaurant);
    setSubscriptionBlocked(null);
    return res.data.user;
  }

  function logout() {
    localStorage.removeItem('kitchen_token');
    localStorage.removeItem('kitchen_user');
    setUser(null);
    setRestaurant(null);
    setSubscriptionBlocked(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, restaurant, subscriptionBlocked, loading, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
