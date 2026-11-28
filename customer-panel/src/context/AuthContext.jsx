import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [sessionReady, setSessionReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const [data, setData] = useState(null);
  const [cart, setCart] = useState([]);

  async function startSessionFromQR(qrToken) {
    setLoading(true);
    setSessionError('');
    try {
      const res = await api.post('/auth/customer/session', { qrToken });
      localStorage.setItem('customer_token', res.data.token);
      await loadBootstrap();
      setSessionReady(true);
    } catch (err) {
      setSessionError(
        err.response?.data?.error || 'Could not start table session. Please re-scan the QR code.'
      );
      setSessionReady(false);
    } finally {
      setLoading(false);
    }
  }

  async function loadBootstrap() {
    const res = await api.get('/customer/bootstrap');
    setData(res.data);
    return res.data;
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qrFromUrl = params.get('qr');

    if (qrFromUrl) {
      startSessionFromQR(qrFromUrl);
      return;
    }

    const existingToken = localStorage.getItem('customer_token');
    if (existingToken) {
      loadBootstrap()
        .then(() => setSessionReady(true))
        .catch(() => {
          localStorage.removeItem('customer_token');
          setSessionReady(false);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  function addToCart(item, size = '') {
    const unitPrice =
      size && item.sizes?.length
        ? item.sizes.find((s) => s.name === size)?.price ?? item.price
        : item.price;

    setCart((prev) => {
      const idx = prev.findIndex((c) => c.menuItemId === item._id && c.size === size);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [
        ...prev,
        {
          menuItemId: item._id,
          name: item.name,
          size,
          unitPrice,
          quantity: 1,
          notes: '',
        },
      ];
    });
  }

  function updateCartQty(menuItemId, size, delta) {
    setCart((prev) =>
      prev
        .map((c) =>
          c.menuItemId === menuItemId && c.size === size
            ? { ...c, quantity: c.quantity + delta }
            : c
        )
        .filter((c) => c.quantity > 0)
    );
  }

  function clearCart() {
    setCart([]);
  }

  return (
    <AuthContext.Provider
      value={{
        sessionReady,
        loading,
        sessionError,
        data,
        setData,
        loadBootstrap,
        startSessionFromQR,
        cart,
        addToCart,
        updateCartQty,
        clearCart,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
