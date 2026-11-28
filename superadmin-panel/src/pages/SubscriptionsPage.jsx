import { useEffect, useState } from 'react';
import { RefreshCw, Ban, CheckCircle } from 'lucide-react';
import api from '../api/axios';
import { ErrorBanner, LoadingSpinner, Modal, StatusBadge } from '../components/UI';

export default function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [assignModal, setAssignModal] = useState(false);
  const [form, setForm] = useState({
    restaurantId: '',
    planId: '',
    billingCycle: 'monthly',
  });
  const [saving, setSaving] = useState(false);

  async function loadAll() {
    try {
      setLoading(true);
      const [sRes, rRes, pRes] = await Promise.all([
        api.get('/superadmin/subscriptions'),
        api.get('/superadmin/restaurants'),
        api.get('/superadmin/plans'),
      ]);
      setSubscriptions(sRes.data.subscriptions);
      setRestaurants(rRes.data.restaurants);
      setPlans(pRes.data.plans);
      setForm({
        restaurantId: rRes.data.restaurants[0]?._id || '',
        planId: pRes.data.plans[0]?._id || '',
        billingCycle: 'monthly',
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load subscriptions');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleAssign(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/superadmin/subscriptions/assign', form);
      setAssignModal(false);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not assign subscription');
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(id, status) {
    try {
      await api.patch(`/superadmin/subscriptions/${id}/status`, { status });
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update status');
    }
  }

  if (loading) return <LoadingSpinner label="Loading subscriptions..." />;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Subscriptions</h1>
          <p className="text-sm text-slate-500">
            Assign plans, renew billing cycles, or suspend access when needed.
          </p>
        </div>
        <button
          onClick={() => setAssignModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <RefreshCw className="w-4 h-4" />
          Assign / Renew Plan
        </button>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-6 py-3.5">Restaurant</th>
              <th className="px-6 py-3.5">Plan & Cycle</th>
              <th className="px-6 py-3.5">Start Date</th>
              <th className="px-6 py-3.5">Expiry Date</th>
              <th className="px-6 py-3.5">Status</th>
              <th className="px-6 py-3.5 text-right">Quick Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {subscriptions.map((sub) => (
              <tr key={sub._id} className="hover:bg-slate-50/70">
                <td className="px-6 py-4 font-semibold text-slate-900">
                  {sub.restaurantId?.name || 'Unknown'}
                </td>
                <td className="px-6 py-4 text-slate-700">
                  {sub.planId?.name || '—'}{' '}
                  <span className="text-xs text-slate-400">({sub.billingCycle})</span>
                </td>
                <td className="px-6 py-4 text-slate-500">
                  {new Date(sub.startDate).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 text-slate-500">
                  {new Date(sub.expiryDate).toLocaleDateString()}
                </td>
                <td className="px-6 py-4">
                  <StatusBadge status={sub.status} />
                </td>
                <td className="px-6 py-4 text-right space-x-2">
                  {sub.status !== 'active' ? (
                    <button
                      onClick={() => updateStatus(sub._id, 'active')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      Activate
                    </button>
                  ) : (
                    <button
                      onClick={() => updateStatus(sub._id, 'suspended')}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      Suspend
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={assignModal}
        title="Assign or Renew Subscription"
        onClose={() => setAssignModal(false)}
      >
        <form onSubmit={handleAssign} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Restaurant</label>
            <select
              value={form.restaurantId}
              onChange={(e) => setForm({ ...form, restaurantId: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              {restaurants.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Plan</label>
            <select
              value={form.planId}
              onChange={(e) => setForm({ ...form, planId: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              {plans.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} (${p.monthlyPrice}/mo · ${p.yearlyPrice}/yr)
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

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAssignModal(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {saving ? 'Applying...' : 'Save Subscription'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
