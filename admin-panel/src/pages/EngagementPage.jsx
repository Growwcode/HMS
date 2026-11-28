import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api from '../api/axios';
import { ErrorBanner, LoadingSpinner, Modal } from '../components/UI';

export default function EngagementPage() {
  const [rewards, setRewards] = useState([]);
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rewardModal, setRewardModal] = useState(false);
  const [rewardForm, setRewardForm] = useState({
    title: '',
    description: '',
    pointsRequired: 100,
    code: '',
  });

  async function loadAll() {
    try {
      setLoading(true);
      const [rRes, gRes] = await Promise.all([
        api.get('/admin/rewards'),
        api.get('/admin/games'),
      ]);
      setRewards(rRes.data.rewards);
      setGames(gRes.data.games);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load rewards and games');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function createReward(e) {
    e.preventDefault();
    try {
      await api.post('/admin/rewards', {
        ...rewardForm,
        pointsRequired: Number(rewardForm.pointsRequired),
      });
      setRewardModal(false);
      setRewardForm({ title: '', description: '', pointsRequired: 100, code: '' });
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create reward');
    }
  }

  async function deleteReward(id) {
    try {
      await api.delete(`/admin/rewards/${id}`);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not delete reward');
    }
  }

  async function toggleGame(game) {
    try {
      await api.put(`/admin/games/${game._id}`, { isActive: !game.isActive });
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update game');
    }
  }

  if (loading) return <LoadingSpinner label="Loading rewards & games..." />;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Rewards & Games</h1>
          <p className="text-sm text-slate-500">
            Keep guests entertained while waiting and reward repeat visits.
          </p>
        </div>
        <button
          onClick={() => setRewardModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
        >
          <Plus className="w-4 h-4" />
          Add Reward
        </button>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Customer Rewards</h2>
          <div className="space-y-3">
            {rewards.map((r) => (
              <div
                key={r._id}
                className="flex items-center justify-between rounded-xl border border-slate-100 p-4"
              >
                <div>
                  <p className="font-semibold text-slate-900">{r.title}</p>
                  <p className="text-xs text-slate-500">
                    {r.pointsRequired} pts · Code: {r.code || '—'}
                  </p>
                </div>
                <button
                  onClick={() => deleteReward(r._id)}
                  className="text-red-500 hover:bg-red-50 p-1.5 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Table Games</h2>
          <div className="space-y-3">
            {games.map((g) => (
              <div
                key={g._id}
                className="flex items-center justify-between rounded-xl border border-slate-100 p-4"
              >
                <div>
                  <p className="font-semibold text-slate-900">{g.name}</p>
                  <p className="text-xs text-slate-500 capitalize">
                    {g.type.replace('_', ' ')} · {g.prizes?.length || 0} prizes
                  </p>
                </div>
                <button
                  onClick={() => toggleGame(g)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    g.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {g.isActive ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal open={rewardModal} title="Add Reward" onClose={() => setRewardModal(false)}>
        <form onSubmit={createReward} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Reward Title *</label>
            <input
              required
              value={rewardForm.title}
              onChange={(e) => setRewardForm({ ...rewardForm, title: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Points Required
              </label>
              <input
                type="number"
                value={rewardForm.pointsRequired}
                onChange={(e) => setRewardForm({ ...rewardForm, pointsRequired: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Promo Code</label>
              <input
                value={rewardForm.code}
                onChange={(e) => setRewardForm({ ...rewardForm, code: e.target.value.toUpperCase() })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <input
              value={rewardForm.description}
              onChange={(e) => setRewardForm({ ...rewardForm, description: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRewardModal(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Save Reward
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
