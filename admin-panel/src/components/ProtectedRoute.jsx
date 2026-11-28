import { Navigate } from 'react-router-dom';
import { Ban } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LoadingSpinner } from './UI';

export default function ProtectedRoute({ children }) {
  const { user, loading, subscriptionBlocked, logout } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <LoadingSpinner label="Loading restaurant dashboard..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (subscriptionBlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md w-full rounded-2xl bg-white p-8 text-center shadow-lg border border-rose-200">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <Ban className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Subscription Inactive</h2>
          <p className="mt-2 text-sm text-slate-600">
            {subscriptionBlocked.error ||
              'Your restaurant subscription is expired or suspended. Please contact platform support to restore access.'}
          </p>
          <button
            onClick={logout}
            className="mt-6 w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return children;
}
