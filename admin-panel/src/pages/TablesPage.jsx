import { useEffect, useState } from 'react';
import { Plus, QrCode, Trash2, Download, ExternalLink } from 'lucide-react';
import api from '../api/axios';
import { ErrorBanner, LoadingSpinner, Modal } from '../components/UI';

export default function TablesPage() {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    tableNumber: '',
    name: '',
    capacity: 4,
    floorArea: 'Main Hall',
  });
  const [qrData, setQrData] = useState(null);

  async function loadTables() {
    try {
      setLoading(true);
      const res = await api.get('/admin/tables');
      setTables(res.data.tables);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load tables');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTables();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    try {
      await api.post('/admin/tables', { ...form, capacity: Number(form.capacity) });
      setModalOpen(false);
      setForm({ tableNumber: '', name: '', capacity: 4, floorArea: 'Main Hall' });
      await loadTables();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create table');
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this table?')) return;
    try {
      await api.delete(`/admin/tables/${id}`);
      await loadTables();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not delete table');
    }
  }

  async function openQR(table) {
    try {
      const res = await api.get(`/admin/tables/${table._id}/qr`);
      setQrData(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not generate QR code');
    }
  }

  if (loading) return <LoadingSpinner label="Loading tables & floor layout..." />;

  const areas = [...new Set(tables.map((t) => t.floorArea || 'Main Hall'))];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tables & QR Codes</h1>
          <p className="text-sm text-slate-500">
            Manage your floor layout and print or download QR codes for each table.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
        >
          <Plus className="w-4 h-4" />
          Add Table
        </button>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {areas.map((area) => (
        <div key={area} className="mb-8">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">
            {area}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {tables
              .filter((t) => (t.floorArea || 'Main Hall') === area)
              .map((table) => (
                <div
                  key={table._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xl font-bold text-slate-900">{table.tableNumber}</span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 capitalize">
                        {table.status}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mt-1">{table.name || 'Standard Table'}</p>
                    <p className="text-xs text-slate-400 mt-0.5">Seats {table.capacity}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      onClick={() => openQR(table)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-50 py-2 text-xs font-semibold text-orange-700 hover:bg-orange-100"
                    >
                      <QrCode className="w-4 h-4" />
                      View QR
                    </button>
                    <button
                      onClick={() => handleDelete(table._id)}
                      className="rounded-xl p-2 text-red-500 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      ))}

      {/* Add Table Modal */}
      <Modal open={modalOpen} title="Add Table" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Table Number *
              </label>
              <input
                required
                value={form.tableNumber}
                onChange={(e) => setForm({ ...form, tableNumber: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                placeholder="e.g. T7"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Seats</label>
              <input
                type="number"
                min="1"
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Label / Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              placeholder="e.g. Corner Booth"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Floor Area</label>
            <input
              value={form.floorArea}
              onChange={(e) => setForm({ ...form, floorArea: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              placeholder="Main Hall, Patio, VIP..."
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
              Add Table
            </button>
          </div>
        </form>
      </Modal>

      {/* QR Code Modal */}
      <Modal
        open={Boolean(qrData)}
        title={`QR Code — Table ${qrData?.tableNumber || ''}`}
        onClose={() => setQrData(null)}
      >
        {qrData && (
          <div className="flex flex-col items-center text-center">
            <img
              src={qrData.qrDataUrl}
              alt="Table QR Code"
              className="w-56 h-56 rounded-xl border border-slate-200 p-2 bg-white"
            />
            <p className="mt-3 text-xs text-slate-500 break-all">{qrData.url}</p>
            <div className="mt-5 flex w-full gap-2">
              <a
                href={qrData.qrDataUrl}
                download={`table-${qrData.tableNumber}-qr.png`}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
              >
                <Download className="w-4 h-4" />
                Download PNG
              </a>
              <a
                href={qrData.url}
                target="_blank"
                rel="noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ExternalLink className="w-4 h-4" />
                Test Link
              </a>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
