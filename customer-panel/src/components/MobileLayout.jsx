import { NavLink, Outlet } from 'react-router-dom';
import { UtensilsCrossed, ShoppingBag, Receipt, Sparkles, Bell } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function MobileLayout() {
  const { data, cart } = useAuth();
  const [calling, setCalling] = useState(false);
  const [toast, setToast] = useState('');

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  async function quickCallWaiter() {
    setCalling(true);
    try {
      await api.post('/customer/help', { type: 'call_waiter', message: 'Guest called waiter' });
      setToast('Waiter notified! Someone will be right with you.');
      setTimeout(() => setToast(''), 3000);
    } catch {
      setToast('Could not reach waiter right now.');
    } finally {
      setCalling(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24 max-w-md mx-auto shadow-xl bg-white relative">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-100 px-4 py-3 flex items-center justify-between">
        <div>
          <h1 className="font-bold text-slate-900 text-base leading-tight">
            {data?.restaurant?.name || 'Restaurant'}
          </h1>
          <span className="inline-block rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-700 mt-0.5">
            Table {data?.table?.tableNumber}
          </span>
        </div>
        <button
          onClick={quickCallWaiter}
          disabled={calling}
          className="inline-flex items-center gap-1.5 rounded-full bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-orange-700 disabled:opacity-60"
        >
          <Bell className="w-3.5 h-3.5" />
          {calling ? 'Calling...' : 'Call Waiter'}
        </button>
      </header>

      {toast && (
        <div className="mx-4 mt-3 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-medium text-white shadow">
          {toast}
        </div>
      )}

      <main className="p-4">
        <Outlet />
      </main>

      {/* Bottom Tab Navigation */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-slate-200 flex items-center justify-around py-2 z-40">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-xs font-medium px-3 py-1 ${
              isActive ? 'text-orange-600' : 'text-slate-500'
            }`
          }
        >
          <UtensilsCrossed className="w-5 h-5" />
          Menu
        </NavLink>

        <NavLink
          to="/cart"
          className={({ isActive }) =>
            `relative flex flex-col items-center gap-0.5 text-xs font-medium px-3 py-1 ${
              isActive ? 'text-orange-600' : 'text-slate-500'
            }`
          }
        >
          <ShoppingBag className="w-5 h-5" />
          Cart
          {cartCount > 0 && (
            <span className="absolute -top-0.5 right-1 rounded-full bg-orange-600 px-1.5 text-[10px] font-bold text-white">
              {cartCount}
            </span>
          )}
        </NavLink>

        <NavLink
          to="/orders"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-xs font-medium px-3 py-1 ${
              isActive ? 'text-orange-600' : 'text-slate-500'
            }`
          }
        >
          <Receipt className="w-5 h-5" />
          Orders & Pay
        </NavLink>

        <NavLink
          to="/extras"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-xs font-medium px-3 py-1 ${
              isActive ? 'text-orange-600' : 'text-slate-500'
            }`
          }
        >
          <Sparkles className="w-5 h-5" />
          Wi-Fi & Fun
        </NavLink>
      </nav>
    </div>
  );
}
