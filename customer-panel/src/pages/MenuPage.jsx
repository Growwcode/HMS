import { useState } from 'react';
import { Plus, Search, Flame } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function MenuPage() {
  const { data, addToCart } = useAuth();
  const [selectedCat, setSelectedCat] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedSizes, setSelectedSizes] = useState({});
  const [addedId, setAddedId] = useState(null);

  const categories = data?.categories || [];
  const items = (data?.menuItems || []).filter((item) => {
    const matchesCat = selectedCat === 'all' || item.categoryId === selectedCat;
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  function handleAdd(item) {
    const defaultSize = item.sizes?.length ? item.sizes[0].name : '';
    const size = selectedSizes[item._id] || defaultSize;
    addToCart(item, size);
    setAddedId(item._id);
    setTimeout(() => setAddedId(null), 900);
  }

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search dishes..."
          className="w-full rounded-2xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm focus:border-orange-500 focus:bg-white focus:outline-none"
        />
      </div>

      {/* Category Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button
          onClick={() => setSelectedCat('all')}
          className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold ${
            selectedCat === 'all'
              ? 'bg-orange-600 text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat._id}
            onClick={() => setSelectedCat(cat._id)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold ${
              selectedCat === cat._id
                ? 'bg-orange-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Menu Cards */}
      <div className="space-y-3">
        {items.map((item) => {
          const activeSize =
            selectedSizes[item._id] || (item.sizes?.length ? item.sizes[0].name : '');
          const displayPrice =
            activeSize && item.sizes?.length
              ? item.sizes.find((s) => s.name === activeSize)?.price ?? item.price
              : item.price;

          return (
            <div
              key={item._id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <h3 className="font-bold text-slate-900">{item.name}</h3>
                  <p className="text-xs text-slate-500 mt-1">{item.description}</p>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {item.spiceLevel && item.spiceLevel !== 'none' && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 capitalize">
                        <Flame className="w-3 h-3" />
                        {item.spiceLevel}
                      </span>
                    )}
                    {(item.allergens || []).map((a) => (
                      <span
                        key={a}
                        className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700"
                      >
                        {a}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="font-bold text-slate-900">${Number(displayPrice).toFixed(2)}</p>
                  <button
                    onClick={() => handleAdd(item)}
                    className={`mt-2 inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      addedId === item._id
                        ? 'bg-emerald-600 text-white'
                        : 'bg-orange-600 text-white hover:bg-orange-700'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {addedId === item._id ? 'Added' : 'Add'}
                  </button>
                </div>
              </div>

              {item.sizes?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                  {item.sizes.map((sz) => (
                    <button
                      key={sz.name}
                      onClick={() =>
                        setSelectedSizes((prev) => ({ ...prev, [item._id]: sz.name }))
                      }
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium border ${
                        activeSize === sz.name
                          ? 'border-orange-600 bg-orange-50 text-orange-700'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {sz.name} (${sz.price})
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
