import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Check } from 'lucide-react';
import api from '../api/axios';
import { ErrorBanner, LoadingSpinner, Modal } from '../components/UI';

const emptyPlan = {
  name: '',
  description: '',
  monthlyPrice: 49,
  yearlyPrice: 490,
  maxTables: 20,
  maxStaff: 15,
  featuresText: 'QR Menu & Ordering, Waiter & Kitchen Panels',
};

export default function PlansPage() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyPlan);
  const [saving, setSaving] = useState(false);

  async function loadPlans() {
    try {
      setLoading(true);
      const res = await api.get('/superadmin/plans');
      setPlans(res.data.plans);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load plans');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPlans();
  }, []);

  function openNew() {
    setEditingId(null);
    setForm(emptyPlan);
    setModalOpen(true);
  }

  function openEdit(plan) {
    setEditingId(plan._id);
    setForm({
      name: plan.name,
      description: plan.description || '',
      monthlyPrice: plan.monthlyPrice,
      yearlyPrice: plan.yearlyPrice,
      maxTables: plan.maxTables,
      maxStaff: plan.maxStaff,
      featuresText: (plan.features || []).join(', '),
    });
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      name: form.name,
      description: form.description,
      monthlyPrice: Number(form.monthlyPrice),
      yearlyPrice: Number(form.yearlyPrice),
      maxTables: Number(form.maxTables),
      maxStaff: Number(form.maxStaff),
      features: form.featuresText
        .split(',')
        .map((f) => f.trim())
        .filter(Boolean),
    };

    try {
      if (editingId) {
        await api.put(`/superadmin/plans/${editingId}`, payload);
      } else {
        await api.post('/superadmin/plans', payload);
      }
      setModalOpen(false);
      await loadPlans();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save plan');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this plan?')) return;
    try {
      await api.delete(`/superadmin/plans/${id}`);
      await loadPlans();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not delete plan');
    }
  }

  if (loading) return <LoadingSpinner label="Loading subscription plans..." />;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Subscription Plans</h1>
          <p className="text-sm text-slate-500">
            Create monthly and yearly pricing tiers for your restaurant customers.
          </p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4" />
          New Plan
        </button>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <div
            key={plan._id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                  <p className="text-sm text-slate-500 mt-0.5">{plan.description}</p>
                </div>
              </div>

              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-slate-900">${plan.monthlyPrice}</span>
                <span className="text-sm text-slate-500">/mo</span>
                <span className="ml-2 text-xs text-slate-400">or ${plan.yearlyPrice}/yr</span>
              </div>

              <div className="mt-3 text-xs text-slate-500">
                Up to {plan.maxTables} tables · {plan.maxStaff} staff
              </div>

              <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                {(plan.features || []).map((feat, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-sm text-slate-700">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    {feat}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex items-center gap-2 pt-4 border-t border-slate-100">
              <button
                onClick={() => openEdit(plan)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </button>
              <button
                onClick={() => handleDelete(plan._id)}
                className="inline-flex items-center justify-center rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit Plan' : 'Create New Plan'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Plan Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Monthly Price ($)
              </label>
              <input
                type="number"
                min="0"
                required
                value={form.monthlyPrice}
                onChange={(e) => setForm({ ...form, monthlyPrice: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Yearly Price ($)
              </label>
              <input
                type="number"
                min="0"
                required
                value={form.yearlyPrice}
                onChange={(e) => setForm({ ...form, yearlyPrice: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Max Tables</label>
              <input
                type="number"
                min="1"
                value={form.maxTables}
                onChange={(e) => setForm({ ...form, maxTables: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Max Staff</label>
              <input
                type="number"
                min="1"
                value={form.maxStaff}
                onChange={(e) => setForm({ ...form, maxStaff: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Features (comma-separated)
            </label>
            <textarea
              rows={2}
              value={form.featuresText}
              onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {saving ? 'Saving...' : 'Save Plan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
