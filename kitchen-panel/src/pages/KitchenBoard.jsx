import { useEffect, useState } from 'react';
import { Bell, CheckCircle2, Clock, Flame, LogOut } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../hooks/useSocket';

const STATIONS = ['all', 'kitchen', 'grill', 'bar', 'dessert'];

function ElapsedTimer({ since }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const diffSec = Math.max(0, Math.floor((now - new Date(since).getTime()) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;

  const badgeColor =
    mins >= 20
      ? 'bg-rose-600 text-white'
      : mins >= 10
      ? 'bg-amber-100 text-amber-800 border border-amber-300'
      : 'bg-slate-100 text-slate-700 border border-slate-200';

  return (
    <span className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${badgeColor}`}>
      <Clock className="w-3.5 h-3.5" />
      {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
    </span>
  );
}

export default function KitchenBoard() {
  const { user, restaurant, logout } = useAuth();
  const [orders, setOrders] = useState([]);
  const [station, setStation] = useState(user?.station || 'all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadOrders(selectedStation = station) {
    try {
      const res = await api.get('/kitchen/orders', {
        params: selectedStation !== 'all' ? { station: selectedStation } : {},
      });
      setOrders(res.data.orders);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load kitchen orders');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders(station);
  }, [station]);

  useSocket({
    'order:new': () => loadOrders(station),
    'order:updated': () => loadOrders(station),
  });

  async function updateStatus(orderId, status) {
    try {
      await api.patch(`/kitchen/orders/${orderId}/status`, { status });
      await loadOrders(station);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update order status');
    }
  }

  const columns = [
    {
      key: 'sent_to_kitchen',
      title: 'New Orders',
      accent: 'border-amber-200 bg-amber-50 text-amber-900',
      badge: 'bg-amber-200/80 text-amber-900',
      nextStatus: 'preparing',
      nextLabel: 'Start Preparing',
      btnClass: 'bg-amber-500 hover:bg-amber-600 text-white',
    },
    {
      key: 'preparing',
      title: 'Preparing',
      accent: 'border-blue-200 bg-blue-50 text-blue-900',
      badge: 'bg-blue-200/80 text-blue-900',
      nextStatus: 'ready',
      nextLabel: 'Mark Ready & Notify Waiter',
      btnClass: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    },
    {
      key: 'ready',
      title: 'Ready for Pickup',
      accent: 'border-emerald-200 bg-emerald-50 text-emerald-900',
      badge: 'bg-emerald-200/80 text-emerald-900',
      nextStatus: null,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-white px-6 py-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            {restaurant?.name || 'Kitchen Display'} — KDS
          </h1>
          <p className="text-xs text-slate-500">Chef: {user?.name}</p>
        </div>

        {/* Station Filter */}
        <div className="flex flex-wrap gap-2">
          {STATIONS.map((st) => (
            <button
              key={st}
              onClick={() => setStation(st)}
              className={`rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wide transition ${
                station === st
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'all' ? 'All Stations' : st}
            </button>
          ))}
        </div>

        <button
          onClick={logout}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </header>

      {error && (
        <div className="mx-6 mt-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex-1 flex items-center justify-center text-slate-500">
          Loading kitchen tickets...
        </div>
      ) : (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-5 p-6">
          {columns.map((col) => {
            const colOrders = orders.filter((o) => o.status === col.key);
            return (
              <div
                key={col.key}
                className="rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col"
              >
                <div className={`rounded-t-2xl border-b px-5 py-3.5 flex items-center justify-between ${col.accent}`}>
                  <h2 className="font-bold text-base">{col.title}</h2>
                  <span className={`rounded-full px-3 py-0.5 text-sm font-bold ${col.badge}`}>
                    {colOrders.length}
                  </span>
                </div>

                <div className="p-4 space-y-4 flex-1 overflow-y-auto bg-slate-50/50">
                  {colOrders.length === 0 ? (
                    <p className="text-center text-sm text-slate-400 py-10">No tickets</p>
                  ) : (
                    colOrders.map((order) => (
                      <div
                        key={order._id}
                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-lg font-extrabold text-slate-900">
                              Table {order.tableNumber}
                            </span>
                            <span className="ml-2 text-xs text-slate-400">
                              #{order.orderNumber}
                            </span>
                          </div>
                          <ElapsedTimer since={order.kitchenSentAt || order.createdAt} />
                        </div>

                        <div className="space-y-2 border-t border-slate-100 pt-3">
                          {order.items
                            .filter((i) => station === 'all' || i.station === station)
                            .map((item, idx) => (
                              <div key={idx} className="flex items-start justify-between text-sm">
                                <div>
                                  <span className="font-bold text-orange-600 mr-2">
                                    {item.quantity}x
                                  </span>
                                  <span className="font-semibold text-slate-900">
                                    {item.name} {item.size ? `(${item.size})` : ''}
                                  </span>
                                  {item.notes && (
                                    <p className="text-xs text-amber-700 mt-0.5">
                                      Note: {item.notes}
                                    </p>
                                  )}
                                </div>
                                <span className="text-[11px] uppercase font-medium text-slate-400">
                                  {item.station}
                                </span>
                              </div>
                            ))}
                        </div>

                        {order.customerNotes && (
                          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
                            Order Note: {order.customerNotes}
                          </div>
                        )}

                        {col.nextStatus ? (
                          <button
                            onClick={() => updateStatus(order._id, col.nextStatus)}
                            className={`w-full rounded-xl py-3 text-sm font-bold flex items-center justify-center gap-2 transition ${col.btnClass}`}
                          >
                            {col.nextStatus === 'preparing' ? (
                              <Flame className="w-4 h-4" />
                            ) : (
                              <Bell className="w-4 h-4" />
                            )}
                            {col.nextLabel}
                          </button>
                        ) : (
                          <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 py-2.5 text-xs font-bold text-emerald-700">
                            <CheckCircle2 className="w-4 h-4" />
                            Waiter Notified
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
