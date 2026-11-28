import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('admin_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [restaurant, setRestaurant] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [subscriptionBlocked, setSubscriptionBlocked] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const onBlocked = (e) => setSubscriptionBlocked(e.detail);
    window.addEventListener('subscription-blocked', onBlocked);
    return () => window.removeEventListener('subscription-blocked', onBlocked);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const impersonateToken = params.get('impersonateToken');
    if (impersonateToken) {
      localStorage.setItem('admin_token', impersonateToken);
      window.history.replaceState({}, '', window.location.pathname);
    }

    const token = localStorage.getItem('admin_token');
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get('/auth/me')
      .then((res) => {
        const u = res.data.user;
        if (!['owner', 'manager', 'superadmin'].includes(u?.role)) {
          throw new Error('Admin access required');
        }
        setUser(u);
        setRestaurant(res.data.restaurant);
        setSubscription(res.data.subscription);
        localStorage.setItem('admin_user', JSON.stringify(u));
      })
      .catch(() => {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    const role = res.data.user?.role;
    if (!['owner', 'manager'].includes(role)) {
      throw new Error('Please sign in with an Owner or Manager account.');
    }
    localStorage.setItem('admin_token', res.data.token);
    localStorage.setItem('admin_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    setRestaurant(res.data.restaurant);
    setSubscription(res.data.subscription);
    setSubscriptionBlocked(null);
    return res.data.user;
  }

  function logout() {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    setUser(null);
    setRestaurant(null);
    setSubscription(null);
    setSubscriptionBlocked(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        restaurant,
        subscription,
        subscriptionBlocked,
        loading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
