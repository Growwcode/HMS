import { Navigate } from 'react-router-dom';
import { Ban, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, loading, subscriptionBlocked, logout } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600">
        <Loader2 className="w-8 h-8 animate-spin text-orange-600 mr-2" />
        Loading Kitchen Display...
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
          <Ban className="w-10 h-10 text-rose-600 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-slate-900">Subscription Inactive</h2>
          <p className="mt-2 text-sm text-slate-600">
            {subscriptionBlocked.error || 'Restaurant subscription is expired or suspended.'}
          </p>
          <button
            onClick={logout}
            className="mt-6 w-full rounded-xl bg-slate-900 text-white py-2.5 text-sm font-bold"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return children;
}
