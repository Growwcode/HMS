import { useEffect, useState } from 'react';
import { Store, CheckCircle2, AlertTriangle, DollarSign, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { ErrorBanner, LoadingSpinner, StatCard, StatusBadge } from '../components/UI';

export default function OverviewPage() {
  const [analytics, setAnalytics] = useState(null);
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const [aRes, rRes] = await Promise.all([
          api.get('/superadmin/analytics'),
          api.get('/superadmin/restaurants'),
        ]);
        setAnalytics(aRes.data);
        setRestaurants(rRes.data.restaurants.slice(0, 5));
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load platform analytics');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <LoadingSpinner label="Loading platform overview..." />;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Platform Overview</h1>
          <p className="text-sm text-slate-500">
            See how your restaurants and subscriptions are performing at a glance.
          </p>
        </div>
        <Link
          to="/restaurants"
          className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          + Onboard Restaurant
        </Link>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {analytics && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            title="Total Restaurants"
            value={analytics.totalRestaurants}
            subtitle={`${analytics.activeSubscriptions} active plans`}
            icon={Store}
            color="indigo"
          />
          <StatCard
            title="Subscription Revenue"
            value={`$${Number(analytics.subscriptionRevenue || 0).toLocaleString()}`}
            subtitle="From plan billing"
            icon={DollarSign}
            color="emerald"
          />
          <StatCard
            title="Platform Orders"
            value={analytics.totalOrders}
            subtitle={`$${Number(analytics.totalOrderVolume || 0).toLocaleString()} order volume`}
            icon={ShoppingBag}
            color="amber"
          />
          <StatCard
            title="Attention Needed"
            value={analytics.expiredSubscriptions + analytics.suspendedSubscriptions}
            subtitle={`${analytics.expiredSubscriptions} expired · ${analytics.suspendedSubscriptions} suspended`}
            icon={
              analytics.expiredSubscriptions + analytics.suspendedSubscriptions > 0
                ? AlertTriangle
                : CheckCircle2
            }
            color={
              analytics.expiredSubscriptions + analytics.suspendedSubscriptions > 0
                ? 'rose'
                : 'emerald'
            }
          />
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Recent Restaurants</h2>
          <Link to="/restaurants" className="text-sm font-medium text-indigo-600 hover:underline">
            View all
          </Link>
        </div>
        <div className="divide-y divide-slate-100">
          {restaurants.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">No restaurants onboarded yet.</p>
          ) : (
            restaurants.map((r) => (
              <div key={r._id} className="flex items-center justify-between px-6 py-4">
                <div>
                  <p className="font-semibold text-slate-900">{r.name}</p>
                  <p className="text-xs text-slate-500">{r.email || r.address || r.slug}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500">
                    {r.subscription?.planId?.name || 'No Plan'}
                  </span>
                  <StatusBadge status={r.subscription?.status || 'none'} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
