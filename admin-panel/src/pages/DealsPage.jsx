import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api from '../api/axios';
import { ErrorBanner, LoadingSpinner, Modal } from '../components/UI';

export default function DealsPage() {
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    code: '',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 0,
  });

  async function loadDeals() {
    try {
      setLoading(true);
      const res = await api.get('/admin/deals');
      setDeals(res.data.deals);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load deals');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDeals();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    try {
      await api.post('/admin/deals', {
        ...form,
        discountValue: Number(form.discountValue),
        minOrderAmount: Number(form.minOrderAmount),
      });
      setModalOpen(false);
      setForm({
        title: '',
        description: '',
        code: '',
        discountType: 'percentage',
        discountValue: 10,
        minOrderAmount: 0,
      });
      await loadDeals();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create deal');
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this deal?')) return;
    try {
      await api.delete(`/admin/deals/${id}`);
      await loadDeals();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not delete deal');
    }
  }

  if (loading) return <LoadingSpinner label="Loading deals..." />;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Deals & Promo Codes</h1>
          <p className="text-sm text-slate-500">
            Create special discounts customers can apply in their QR cart.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
        >
          <Plus className="w-4 h-4" />
          New Deal
        </button>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {deals.map((deal) => (
          <div
            key={deal._id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between">
                <h3 className="font-bold text-slate-900">{deal.title}</h3>
                {deal.code && (
                  <span className="rounded-lg bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-700">
                    {deal.code}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-600">{deal.description}</p>
              <p className="mt-3 text-xs text-slate-500">
                Discount:{' '}
                <strong>
                  {deal.discountType === 'percentage'
                    ? `${deal.discountValue}%`
                    : `$${deal.discountValue}`}
                </strong>{' '}
                (Min order: ${deal.minOrderAmount || 0})
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => handleDelete(deal._id)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} title="Create Deal" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Promo Code *</label>
            <input
              required
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              placeholder="e.g. LUNCH15"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
              <select
                value={form.discountType}
                onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed ($)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Value</label>
              <input
                type="number"
                required
                value={form.discountValue}
                onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Minimum Order ($)
            </label>
            <input
              type="number"
              value={form.minOrderAmount}
              onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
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
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Save Deal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
