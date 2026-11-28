import { useState } from 'react';
import { QrCode } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ErrorBanner, LoadingSpinner } from './UI';

export default function ProtectedRoute({ children }) {
  const { sessionReady, loading, sessionError, startSessionFromQR } = useAuth();
  const [manualQr, setManualQr] = useState('demo-table-1');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <LoadingSpinner label="Opening your table menu..." />
      </div>
    );
  }

  if (!sessionReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-5">
        <div className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-lg border border-slate-200 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
            <QrCode className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Scan Table QR Code</h1>
          <p className="mt-1 text-sm text-slate-500">
            Point your phone camera at the QR code on your table, or enter a table code below to
            preview.
          </p>

          <div className="mt-4 text-left">
            <ErrorBanner message={sessionError} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              startSessionFromQR(manualQr.trim());
            }}
            className="mt-4 space-y-3"
          >
            <input
              value={manualQr}
              onChange={(e) => setManualQr(e.target.value)}
              placeholder="e.g. demo-table-1"
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-center font-medium"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-orange-600 py-3 text-sm font-semibold text-white hover:bg-orange-700"
            >
              Open Table Menu
            </button>
          </form>
        </div>
      </div>
    );
  }

  return children;
}
