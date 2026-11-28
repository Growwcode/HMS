import { useEffect, useState } from 'react';
import { DollarSign, ShoppingBag, Star, TrendingUp } from 'lucide-react';
import api from '../api/axios';
import { ErrorBanner, LoadingSpinner, StatCard } from '../components/UI';

export default function ReportsPage() {
  const [reports, setReports] = useState(null);
  const [sub, setSub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const [repRes, subRes] = await Promise.all([
          api.get('/admin/reports'),
          api.get('/admin/subscription'),
        ]);
        setReports(repRes.data);
        setSub(subRes.data.subscription);
      } catch (err) {
        setError(err.response?.data?.error || 'Could not load reports');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <LoadingSpinner label="Loading sales & reports..." />;

  const s = reports?.summary || {};

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports & Overview</h1>
          <p className="text-sm text-slate-500">
            Track your sales, popular dishes, busy hours, and customer feedback.
          </p>
        </div>
        {sub && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
            Plan: <strong>{sub.planId?.name}</strong> · Active until{' '}
            {new Date(sub.expiryDate).toLocaleDateString()}
          </div>
        )}
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Total Sales"
          value={`$${Number(s.totalSales || 0).toFixed(2)}`}
          subtitle={`Tips: $${Number(s.totalTips || 0).toFixed(2)}`}
          icon={DollarSign}
          color="emerald"
        />
        <StatCard
          title="Total Orders"
          value={s.totalOrders || 0}
          subtitle={`Avg $${Number(s.avgOrderValue || 0).toFixed(2)} / order`}
          icon={ShoppingBag}
          color="orange"
        />
        <StatCard
          title="Customer Rating"
          value={s.avgRating ? `${s.avgRating} / 5` : 'No ratings'}
          subtitle={`${s.reviewCount || 0} reviews`}
          icon={Star}
          color="amber"
        />
        <StatCard
          title="Top Dish"
          value={reports?.topDishes?.[0]?.name || '—'}
          subtitle={
            reports?.topDishes?.[0] ? `${reports.topDishes[0].quantity} sold` : 'No orders yet'
          }
          icon={TrendingUp}
          color="blue"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Top Dishes */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Top Dishes</h2>
          {reports?.topDishes?.length ? (
            <div className="space-y-3">
              {reports.topDishes.map((dish, i) => (
                <div key={dish.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-orange-50 text-orange-700 text-xs font-bold flex items-center justify-center">
                      {i + 1}
                    </span>
                    <span className="font-medium text-slate-800">{dish.name}</span>
                  </div>
                  <div className="text-slate-600">
                    <span className="font-semibold">{dish.quantity}</span> sold · $
                    {Number(dish.revenue).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No dish sales recorded yet.</p>
          )}
        </div>

        {/* Peak Hours */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Peak Hours</h2>
          {reports?.peakHours?.length ? (
            <div className="space-y-3">
              {reports.peakHours.map((h) => (
                <div key={h.hour} className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700">
                    {String(h.hour).padStart(2, '0')}:00 – {String(h.hour).padStart(2, '0')}:59
                  </span>
                  <span className="text-slate-600">
                    {h.orders} orders · ${Number(h.revenue).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No hourly order data yet.</p>
          )}
        </div>
      </div>

      {/* Recent Reviews */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900 mb-4">Recent Customer Reviews</h2>
        {reports?.reviews?.length ? (
          <div className="divide-y divide-slate-100">
            {reports.reviews.map((rev) => (
              <div key={rev._id} className="py-3 flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium text-slate-900">{rev.customerName}</p>
                  <p className="text-sm text-slate-600 mt-0.5">{rev.comment || 'No comment'}</p>
                </div>
                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 shrink-0">
                  ★ {rev.rating}/5
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">No customer reviews yet.</p>
        )}
      </div>
    </div>
  );
}
