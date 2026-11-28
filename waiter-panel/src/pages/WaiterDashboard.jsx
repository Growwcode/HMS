import { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  ChefHat,
  CreditCard,
  LogOut,
  Plus,
  Utensils,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../hooks/useSocket';
import { ErrorBanner, LoadingSpinner, Modal } from '../components/UI';

const tableColors = {
  available: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  occupied: 'border-blue-200 bg-blue-50 text-blue-900',
  reserved: 'border-amber-200 bg-amber-50 text-amber-900',
  billing: 'border-purple-200 bg-purple-50 text-purple-900',
};

export default function WaiterDashboard() {
  const { user, restaurant, logout } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('floor');
  const [readyAlert, setReadyAlert] = useState('');

  // Manual order modal
  const [orderModal, setOrderModal] = useState(false);
  const [selectedTableId, setSelectedTableId] = useState('');
  const [manualItems, setManualItems] = useState([]);
  const [manualNotes, setManualNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Selected table actions
  const [activeTable, setActiveTable] = useState(null);

  async function loadDashboard() {
    try {
      const res = await api.get('/waiter/dashboard');
      setData(res.data);
      if (!selectedTableId && res.data.tables?.length) {
        setSelectedTableId(res.data.tables[0]._id);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load waiter dashboard');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  useSocket({
    'order:new': () => loadDashboard(),
    'order:updated': () => loadDashboard(),
    'help:new': () => loadDashboard(),
    'help:updated': () => loadDashboard(),
    'table:updated': () => loadDashboard(),
    'kitchen:ready': (info) => {
      setReadyAlert(`Order #${info.orderNumber} for Table ${info.tableNumber} is READY!`);
      loadDashboard();
      setTimeout(() => setReadyAlert(''), 8000);
    },
  });

  async function sendToKitchen(orderId) {
    try {
      await api.post(`/waiter/orders/${orderId}/send-to-kitchen`);
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not send to kitchen');
    }
  }

  async function markServed(orderId) {
    try {
      await api.patch(`/waiter/orders/${orderId}/status`, { status: 'served' });
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not mark served');
    }
  }

  async function markPaid(orderId) {
    try {
      await api.post(`/waiter/orders/${orderId}/mark-paid`, { method: 'cash', freeTable: true });
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not mark paid');
    }
  }

  async function resolveHelp(helpId) {
    try {
      await api.patch(`/waiter/help/${helpId}`, { status: 'resolved' });
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not resolve request');
    }
  }

  async function updateTableStatus(tableId, status) {
    try {
      await api.patch(`/waiter/tables/${tableId}/status`, { status });
      setActiveTable(null);
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update table');
    }
  }

  function addManualItem(menuItem) {
    setManualItems((prev) => {
      const idx = prev.findIndex((i) => i.menuItemId === menuItem._id);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [...prev, { menuItemId: menuItem._id, name: menuItem.name, quantity: 1 }];
    });
  }

  async function submitManualOrder(e) {
    e.preventDefault();
    if (!selectedTableId || manualItems.length === 0) return;
    setSubmitting(true);
    try {
      await api.post('/waiter/orders', {
        tableId: selectedTableId,
        items: manualItems,
        customerNotes: manualNotes,
        sendToKitchenNow: true,
      });
      setOrderModal(false);
      setManualItems([]);
      setManualNotes('');
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not place manual order');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingSpinner label="Loading floor map & orders..." />;

  const tables = data?.tables || [];
  const orders = data?.orders || [];
  const helpRequests = data?.helpRequests || [];
  const menuItems = data?.menuItems || [];

  return (
    <div className="min-h-screen bg-slate-50 pb-8">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <div>
          <h1 className="font-bold text-slate-900 text-base">
            {restaurant?.name || 'Waiter Station'}
          </h1>
          <p className="text-xs text-slate-500">Signed in as {user?.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setOrderModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            Manual Order
          </button>
          <button
            onClick={logout}
            className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-4 space-y-4">
        <ErrorBanner message={error} onDismiss={() => setError('')} />

        {readyAlert && (
          <div className="flex items-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            {readyAlert}
          </div>
        )}

        {/* Highlighted Help Requests */}
        {helpRequests.length > 0 && (
          <div className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-4 space-y-2">
            <h2 className="text-sm font-bold text-rose-800 flex items-center gap-2">
              <Bell className="w-4 h-4 animate-bounce" />
              Active Guest Requests ({helpRequests.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {helpRequests.map((req) => (
                <div
                  key={req._id}
                  className="flex items-center justify-between rounded-xl bg-white p-3 border border-rose-200 shadow-sm"
                >
                  <div>
                    <p className="font-bold text-slate-900 text-sm">Table {req.tableNumber}</p>
                    <p className="text-xs text-rose-700 capitalize">
                      {req.message || req.type.replace('_', ' ')}
                    </p>
                  </div>
                  <button
                    onClick={() => resolveHelp(req._id)}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    Done
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Mobile/Tablet Tab Switcher */}
        <div className="flex gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 w-fit">
          <button
            onClick={() => setTab('floor')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === 'floor' ? 'bg-blue-600 text-white' : 'text-slate-600'
            }`}
          >
            Floor Map ({tables.length})
          </button>
          <button
            onClick={() => setTab('orders')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === 'orders' ? 'bg-blue-600 text-white' : 'text-slate-600'
            }`}
          >
            Live Orders ({orders.length})
          </button>
        </div>

        {/* Floor Map */}
        {tab === 'floor' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {tables.map((table) => {
              const hasHelp = helpRequests.some((h) => h.tableId === table._id);
              const tableOrders = orders.filter((o) => o.tableId === table._id);

              return (
                <button
                  key={table._id}
                  onClick={() => setActiveTable(table)}
                  className={`relative rounded-2xl border-2 p-4 text-left transition hover:shadow-md ${
                    tableColors[table.status] || tableColors.available
                  }`}
                >
                  {hasHelp && (
                    <span className="absolute -top-2 -right-2 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                      HELP!
                    </span>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-bold">{table.tableNumber}</span>
                    <span className="text-[11px] font-semibold uppercase">{table.status}</span>
                  </div>
                  <p className="text-xs opacity-75 mt-1">{table.floorArea}</p>
                  <p className="text-xs font-medium mt-2">
                    {tableOrders.length > 0
                      ? `${tableOrders.length} active order(s)`
                      : `Seats ${table.capacity}`}
                  </p>
                </button>
              );
            })}
          </div>
        )}

        {/* Live Orders */}
        {tab === 'orders' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {orders.length === 0 ? (
              <p className="text-sm text-slate-500">No active orders right now.</p>
            ) : (
              orders.map((order) => (
                <div
                  key={order._id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900">
                        Table {order.tableNumber} · #{order.orderNumber}
                      </span>
                      <p className="text-xs text-slate-500 capitalize">
                        Source: {order.source} · Status: {order.status.replace(/_/g, ' ')}
                      </p>
                    </div>
                    <span className="font-bold text-slate-900">${Number(order.total).toFixed(2)}</span>
                  </div>

                  <div className="space-y-1 text-xs text-slate-700 border-t border-slate-100 pt-2">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>
                          {item.quantity}x {item.name} {item.size ? `(${item.size})` : ''}
                        </span>
                        <span>${(item.unitPrice * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                    {order.status === 'pending_waiter' && (
                      <button
                        onClick={() => sendToKitchen(order._id)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-600 py-2 text-xs font-bold text-white hover:bg-orange-700"
                      >
                        <ChefHat className="w-4 h-4" />
                        Send to Kitchen
                      </button>
                    )}

                    {order.status === 'ready' && (
                      <button
                        onClick={() => markServed(order._id)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <Utensils className="w-4 h-4" />
                        Mark Served
                      </button>
                    )}

                    {order.paymentStatus !== 'paid' && (
                      <button
                        onClick={() => markPaid(order._id)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800"
                      >
                        <CreditCard className="w-4 h-4" />
                        Mark Paid
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Table Status Modal */}
      <Modal
        open={Boolean(activeTable)}
        title={`Table ${activeTable?.tableNumber || ''} Actions`}
        onClose={() => setActiveTable(null)}
      >
        {activeTable && (
          <div className="space-y-4">
            <p className="text-xs text-slate-500">Change table status:</p>
            <div className="grid grid-cols-2 gap-2">
              {['available', 'occupied', 'reserved', 'billing'].map((st) => (
                <button
                  key={st}
                  onClick={() => updateTableStatus(activeTable._id, st)}
                  className="rounded-xl border border-slate-200 py-2.5 text-sm font-semibold capitalize hover:bg-slate-50"
                >
                  {st}
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                setSelectedTableId(activeTable._id);
                setActiveTable(null);
                setOrderModal(true);
              }}
              className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white"
            >
              Take Manual Order for Table {activeTable.tableNumber}
            </button>
          </div>
        )}
      </Modal>

      {/* Manual Order Modal */}
      <Modal
        open={orderModal}
        title="Take Manual Order"
        onClose={() => setOrderModal(false)}
      >
        <form onSubmit={submitManualOrder} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Table</label>
            <select
              value={selectedTableId}
              onChange={(e) => setSelectedTableId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              {tables.map((t) => (
                <option key={t._id} value={t._id}>
                  Table {t.tableNumber} ({t.floorArea})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Tap Dishes to Add</label>
            <div className="max-h-48 overflow-y-auto grid grid-cols-2 gap-2">
              {menuItems.map((m) => (
                <button
                  key={m._id}
                  type="button"
                  onClick={() => addManualItem(m)}
                  className="rounded-xl border border-slate-200 p-2 text-left text-xs hover:bg-blue-50"
                >
                  <p className="font-semibold text-slate-900 truncate">{m.name}</p>
                  <p className="text-slate-500">${Number(m.price).toFixed(2)}</p>
                </button>
              ))}
            </div>
          </div>

          {manualItems.length > 0 && (
            <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1">
              <p className="font-bold text-slate-700">Selected Items:</p>
              {manualItems.map((i) => (
                <div key={i.menuItemId} className="flex justify-between">
                  <span>
                    {i.quantity}x {i.name}
                  </span>
                </div>
              ))}
            </div>
          )}

          <input
            value={manualNotes}
            onChange={(e) => setManualNotes(e.target.value)}
            placeholder="Special notes (optional)"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />

          <button
            type="submit"
            disabled={submitting || manualItems.length === 0}
            className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {submitting ? 'Sending...' : 'Send Order to Kitchen'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
