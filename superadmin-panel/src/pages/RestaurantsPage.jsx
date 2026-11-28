import { useEffect, useState } from 'react';
import { Plus, Search, ExternalLink, Power } from 'lucide-react';
import api from '../api/axios';
import { ErrorBanner, LoadingSpinner, Modal, StatusBadge } from '../components/UI';

const initialForm = {
  name: '',
  email: '',
  phone: '',
  address: '',
  currency: 'USD',
  ownerName: '',
  ownerEmail: '',
  ownerPassword: '',
  planId: '',
  billingCycle: 'monthly',
};

export default function RestaurantsPage() {
  const [restaurants, setRestaurants] = useState([]);
  const [plans, setPlans] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [impersonationInfo, setImpersonationInfo] = useState(null);

  async function loadData() {
    try {
      setLoading(true);
      const [rRes, pRes] = await Promise.all([
        api.get('/superadmin/restaurants'),
        api.get('/superadmin/plans'),
      ]);
      setRestaurants(rRes.data.restaurants);
      setPlans(pRes.data.plans);
      if (pRes.data.plans.length > 0 && !form.planId) {
        setForm((prev) => ({ ...prev, planId: pRes.data.plans[0]._id }));
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load restaurants');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleOnboard(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/superadmin/restaurants', form);
      setShowModal(false);
      setForm({ ...initialForm, planId: plans[0]?._id || '' });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create restaurant');
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(id) {
    try {
      await api.delete(`/superadmin/restaurants/${id}`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update restaurant status');
    }
  }

  async function handleImpersonate(restaurant) {
    try {
      const res = await api.post(`/superadmin/impersonate/${restaurant._id}`);
      const adminUrl = import.meta.env.VITE_ADMIN_APP_URL || 'http://localhost:5174';
      const targetUrl = `${adminUrl}/?impersonateToken=${encodeURIComponent(res.data.token)}`;
      setImpersonationInfo({
        restaurantName: restaurant.name,
        url: targetUrl,
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Could not impersonate restaurant');
    }
  }

  const filtered = restaurants.filter(
    (r) =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      (r.email || '').toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <LoadingSpinner label="Loading restaurants..." />;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Restaurants</h1>
          <p className="text-sm text-slate-500">
            Add new restaurants, check their status, or jump into their admin panel.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4" />
          Onboard Restaurant
        </button>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      <div className="mb-4 relative max-w-sm">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or email..."
          className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-6 py-3.5">Restaurant</th>
              <th className="px-6 py-3.5">Plan</th>
              <th className="px-6 py-3.5">Subscription</th>
              <th className="px-6 py-3.5">Expires</th>
              <th className="px-6 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((r) => (
              <tr key={r._id} className="hover:bg-slate-50/70">
                <td className="px-6 py-4">
                  <div className="font-semibold text-slate-900">{r.name}</div>
                  <div className="text-xs text-slate-500">{r.email || r.address || r.slug}</div>
                </td>
                <td className="px-6 py-4 text-slate-700">
                  {r.subscription?.planId?.name || '—'}
                </td>
                <td className="px-6 py-4">
                  <StatusBadge status={r.subscription?.status || 'none'} />
                </td>
                <td className="px-6 py-4 text-slate-500">
                  {r.subscription?.expiryDate
                    ? new Date(r.subscription.expiryDate).toLocaleDateString()
                    : '—'}
                </td>
                <td className="px-6 py-4 text-right space-x-2">
                  <button
                    onClick={() => handleImpersonate(r)}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Impersonate
                  </button>
                  <button
                    onClick={() => toggleActive(r._id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      r.isActive
                        ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    {r.isActive ? 'Disable' : 'Enable'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Onboard Restaurant Modal */}
      <Modal
        open={showModal}
        title="Onboard New Restaurant"
        onClose={() => setShowModal(false)}
      >
        <form onSubmit={handleOnboard} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Restaurant Name *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                placeholder="e.g. Bistro 24"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Currency</label>
              <input
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Restaurant Email
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <hr className="border-slate-100" />
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Owner Login Account
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Owner Name *</label>
              <input
                required
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Owner Email *</label>
              <input
                type="email"
                required
                value={form.ownerEmail}
                onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Owner Password *
            </label>
            <input
              type="password"
              required
              value={form.ownerPassword}
              onChange={(e) => setForm({ ...form, ownerPassword: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Initial Plan</label>
              <select
                value={form.planId}
                onChange={(e) => setForm({ ...form, planId: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">No plan yet</option>
                {plans.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} (${p.monthlyPrice}/mo)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Billing Cycle</label>
              <select
                value={form.billingCycle}
                onChange={(e) => setForm({ ...form, billingCycle: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? 'Creating...' : 'Create Restaurant'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Impersonation Ready Modal */}
      <Modal
        open={Boolean(impersonationInfo)}
        title={`Impersonate ${impersonationInfo?.restaurantName || ''}`}
        onClose={() => setImpersonationInfo(null)}
      >
        <p className="text-sm text-slate-600 mb-4">
          A temporary owner session has been created. Click below to open the Admin Panel as this
          restaurant.
        </p>
        <a
          href={impersonationInfo?.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <ExternalLink className="w-4 h-4" />
          Open Admin Panel
        </a>
      </Modal>
    </div>
  );
}
