import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import api from '../api/axios';
import { ErrorBanner, LoadingSpinner, Modal } from '../components/UI';

const emptyItem = {
  name: '',
  categoryId: '',
  description: '',
  price: '',
  spiceLevel: 'none',
  allergensText: '',
  station: 'kitchen',
  sizesText: '',
  isAvailable: true,
};

export default function MenuPage() {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [catModal, setCatModal] = useState(false);
  const [catForm, setCatForm] = useState({ name: '', station: 'kitchen', sortOrder: 0 });

  const [itemModal, setItemModal] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);
  const [itemForm, setItemForm] = useState(emptyItem);
  const [saving, setSaving] = useState(false);

  async function loadAll() {
    try {
      setLoading(true);
      const [cRes, iRes] = await Promise.all([
        api.get('/admin/categories'),
        api.get('/admin/menu-items'),
      ]);
      setCategories(cRes.data.categories);
      setItems(iRes.data.items);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load menu');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleSaveCategory(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/admin/categories', {
        ...catForm,
        sortOrder: Number(catForm.sortOrder),
      });
      setCatModal(false);
      setCatForm({ name: '', station: 'kitchen', sortOrder: 0 });
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create category');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteCategory(id) {
    if (!window.confirm('Delete this category?')) return;
    try {
      await api.delete(`/admin/categories/${id}`);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not delete category');
    }
  }

  function openNewItem() {
    setEditingItemId(null);
    setItemForm({ ...emptyItem, categoryId: categories[0]?._id || '' });
    setItemModal(true);
  }

  function openEditItem(item) {
    setEditingItemId(item._id);
    setItemForm({
      name: item.name,
      categoryId: item.categoryId?._id || item.categoryId || '',
      description: item.description || '',
      price: item.price,
      spiceLevel: item.spiceLevel || 'none',
      allergensText: (item.allergens || []).join(', '),
      station: item.station || 'kitchen',
      sizesText: (item.sizes || []).map((s) => `${s.name}:${s.price}`).join(', '),
      isAvailable: item.isAvailable !== false,
    });
    setItemModal(true);
  }

  async function handleSaveItem(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const sizes = itemForm.sizesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((pair) => {
        const [name, p] = pair.split(':');
        return { name: name?.trim(), price: Number(p) || Number(itemForm.price) };
      })
      .filter((s) => s.name);

    const payload = {
      name: itemForm.name,
      categoryId: itemForm.categoryId,
      description: itemForm.description,
      price: Number(itemForm.price),
      spiceLevel: itemForm.spiceLevel,
      station: itemForm.station,
      isAvailable: itemForm.isAvailable,
      allergens: itemForm.allergensText
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean),
      sizes,
    };

    try {
      if (editingItemId) {
        await api.put(`/admin/menu-items/${editingItemId}`, payload);
      } else {
        await api.post('/admin/menu-items', payload);
      }
      setItemModal(false);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save menu item');
    } finally {
      setSaving(false);
    }
  }

  async function toggleAvailability(item) {
    try {
      await api.put(`/admin/menu-items/${item._id}`, { isAvailable: !item.isAvailable });
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update item');
    }
  }

  async function handleDeleteItem(id) {
    if (!window.confirm('Delete this dish?')) return;
    try {
      await api.delete(`/admin/menu-items/${id}`);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not delete item');
    }
  }

  if (loading) return <LoadingSpinner label="Loading menu..." />;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Menu & Categories</h1>
          <p className="text-sm text-slate-500">
            Organize dishes, prices, sizes, spice levels, and allergen tags.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setCatModal(true)}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            + Add Category
          </button>
          <button
            onClick={openNewItem}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
          >
            <Plus className="w-4 h-4" />
            Add Dish
          </button>
        </div>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {/* Categories strip */}
      <div className="mb-6 flex flex-wrap gap-2">
        {categories.map((cat) => (
          <div
            key={cat._id}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 shadow-sm"
          >
            <span>{cat.name}</span>
            <span className="text-xs text-slate-400">({cat.station})</span>
            <button
              onClick={() => handleDeleteCategory(cat._id)}
              className="text-slate-400 hover:text-red-500"
              title="Delete category"
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {/* Menu items grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => (
          <div
            key={item._id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-900">{item.name}</h3>
                  <p className="text-xs text-orange-600 font-medium">
                    {item.categoryId?.name || 'Uncategorized'} · {item.station}
                  </p>
                </div>
                <span className="font-bold text-slate-900">${Number(item.price).toFixed(2)}</span>
              </div>
              <p className="mt-2 text-sm text-slate-600 line-clamp-2">{item.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {item.spiceLevel && item.spiceLevel !== 'none' && (
                  <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700">
                    Spice: {item.spiceLevel}
                  </span>
                )}
                {(item.allergens || []).map((a) => (
                  <span
                    key={a}
                    className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700"
                  >
                    {a}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
              <button
                onClick={() => toggleAvailability(item)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  item.isAvailable
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {item.isAvailable ? 'Available' : 'Sold Out'}
              </button>
              <div className="flex gap-1.5">
                <button
                  onClick={() => openEditItem(item)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDeleteItem(item._id)}
                  className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Category Modal */}
      <Modal open={catModal} title="Add Category" onClose={() => setCatModal(false)}>
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Category Name *</label>
            <input
              required
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              placeholder="e.g. Appetizers"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kitchen Station
            </label>
            <select
              value={catForm.station}
              onChange={(e) => setCatForm({ ...catForm, station: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="kitchen">Kitchen</option>
              <option value="grill">Grill</option>
              <option value="bar">Bar</option>
              <option value="dessert">Dessert</option>
              <option value="general">General</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCatModal(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Save Category
            </button>
          </div>
        </form>
      </Modal>

      {/* Menu Item Modal */}
      <Modal
        open={itemModal}
        title={editingItemId ? 'Edit Dish' : 'Add New Dish'}
        onClose={() => setItemModal(false)}
      >
        <form onSubmit={handleSaveItem} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Dish Name *</label>
            <input
              required
              value={itemForm.name}
              onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category *</label>
              <select
                required
                value={itemForm.categoryId}
                onChange={(e) => setItemForm({ ...itemForm, categoryId: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Base Price ($) *</label>
              <input
                type="number"
                step="0.01"
                required
                value={itemForm.price}
                onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea
              rows={2}
              value={itemForm.description}
              onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Spice Level</label>
              <select
                value={itemForm.spiceLevel}
                onChange={(e) => setItemForm({ ...itemForm, spiceLevel: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="none">None</option>
                <option value="mild">Mild</option>
                <option value="medium">Medium</option>
                <option value="hot">Hot</option>
                <option value="extra-hot">Extra Hot</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Station</label>
              <select
                value={itemForm.station}
                onChange={(e) => setItemForm({ ...itemForm, station: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="kitchen">Kitchen</option>
                <option value="grill">Grill</option>
                <option value="bar">Bar</option>
                <option value="dessert">Dessert</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Allergens (comma-separated, e.g. Dairy, Gluten, Nuts)
            </label>
            <input
              value={itemForm.allergensText}
              onChange={(e) => setItemForm({ ...itemForm, allergensText: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Sizes (optional, e.g. Regular:12, Large:16)
            </label>
            <input
              value={itemForm.sizesText}
              onChange={(e) => setItemForm({ ...itemForm, sizesText: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setItemModal(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white"
            >
              {saving ? 'Saving...' : 'Save Dish'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
