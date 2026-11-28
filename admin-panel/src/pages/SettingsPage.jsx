import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import api from '../api/axios';
import { ErrorBanner, LoadingSpinner } from '../components/UI';

export default function SettingsPage() {
  const [restaurant, setRestaurant] = useState(null);
  const [settings, setSettings] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const [setRes, subRes] = await Promise.all([
          api.get('/admin/settings'),
          api.get('/admin/subscription'),
        ]);
        setRestaurant(setRes.data.restaurant);
        setSettings(setRes.data.settings);
        setSubscription(subRes.data.subscription);
      } catch (err) {
        setError(err.response?.data?.error || 'Could not load settings');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    setError('');
    try {
      await api.put('/admin/settings', {
        restaurant: {
          name: restaurant.name,
          phone: restaurant.phone,
          address: restaurant.address,
          taxRate: Number(restaurant.taxRate),
          wifiName: restaurant.wifiName,
          wifiPassword: restaurant.wifiPassword,
        },
        settings: {
          allowSplitBill: settings.allowSplitBill,
          enableRewards: settings.enableRewards,
          enableGames: settings.enableGames,
          autoSendToKitchen: settings.autoSendToKitchen,
          receiptFooter: settings.receiptFooter,
        },
      });
      setSavedMsg('Settings saved!');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save settings');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingSpinner label="Loading settings..." />;

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Settings & Subscription</h1>
        <p className="text-sm text-slate-500">
          Configure guest Wi-Fi, taxes, ordering preferences, and view your plan.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {savedMsg && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="w-4 h-4" />
          {savedMsg}
        </div>
      )}

      {subscription && (
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-2">Current Subscription</h2>
          <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
            <div>
              <p className="font-bold text-orange-600 text-lg">
                {subscription.planId?.name || 'Active Plan'}
              </p>
              <p className="text-slate-500 capitalize">
                Billing: {subscription.billingCycle} · Status: {subscription.status}
              </p>
            </div>
            <div className="text-right">
              <p className="text-slate-500">Valid Until</p>
              <p className="font-semibold text-slate-900">
                {new Date(subscription.expiryDate).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>
      )}

      {restaurant && settings && (
        <form
          onSubmit={handleSave}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Restaurant Name
              </label>
              <input
                value={restaurant.name || ''}
                onChange={(e) => setRestaurant({ ...restaurant, name: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tax Rate (%)</label>
              <input
                type="number"
                step="0.1"
                value={restaurant.taxRate || 0}
                onChange={(e) => setRestaurant({ ...restaurant, taxRate: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Guest Wi-Fi Name
              </label>
              <input
                value={restaurant.wifiName || ''}
                onChange={(e) => setRestaurant({ ...restaurant, wifiName: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Guest Wi-Fi Password
              </label>
              <input
                value={restaurant.wifiPassword || ''}
                onChange={(e) => setRestaurant({ ...restaurant, wifiPassword: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <label className="flex items-center gap-3 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(settings.allowSplitBill)}
                onChange={(e) => setSettings({ ...settings, allowSplitBill: e.target.checked })}
                className="rounded text-orange-600"
              />
              Allow customers to split the bill
            </label>
            <label className="flex items-center gap-3 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(settings.autoSendToKitchen)}
                onChange={(e) => setSettings({ ...settings, autoSendToKitchen: e.target.checked })}
                className="rounded text-orange-600"
              />
              Auto-send QR orders straight to Kitchen (skip waiter confirmation)
            </label>
            <label className="flex items-center gap-3 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(settings.enableRewards)}
                onChange={(e) => setSettings({ ...settings, enableRewards: e.target.checked })}
                className="rounded text-orange-600"
              />
              Show Rewards tab in Customer QR App
            </label>
            <label className="flex items-center gap-3 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(settings.enableGames)}
                onChange={(e) => setSettings({ ...settings, enableGames: e.target.checked })}
                className="rounded text-orange-600"
              />
              Show Games tab in Customer QR App
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
