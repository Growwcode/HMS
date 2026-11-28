import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { ErrorBanner } from '../components/UI';

export default function CartPage() {
  const { cart, updateCartQty, clearCart, loadBootstrap, data } = useAuth();
  const navigate = useNavigate();
  const [dealCode, setDealCode] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const taxRate = data?.restaurant?.taxRate || 0;
  const estimatedTax = (subtotal * taxRate) / 100;

  async function placeOrder() {
    setError('');
    setSubmitting(true);
    try {
      await api.post('/customer/orders', {
        items: cart,
        dealCode,
        customerNotes: notes,
      });
      clearCart();
      await loadBootstrap();
      navigate('/orders');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not place order');
    } finally {
      setSubmitting(false);
    }
  }

  if (cart.length === 0) {
    return (
      <div className="py-16 text-center">
        <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-900">Your cart is empty</h2>
        <p className="text-sm text-slate-500 mt-1">Add some delicious dishes from the menu.</p>
        <button
          onClick={() => navigate('/')}
          className="mt-5 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Browse Menu
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-slate-900">Your Order Cart</h2>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      <div className="space-y-2.5">
        {cart.map((item) => (
          <div
            key={`${item.menuItemId}-${item.size}`}
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5"
          >
            <div>
              <p className="font-semibold text-slate-900 text-sm">
                {item.name} {item.size ? `(${item.size})` : ''}
              </p>
              <p className="text-xs text-slate-500">
                ${Number(item.unitPrice).toFixed(2)} each
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => updateCartQty(item.menuItemId, item.size, -1)}
                className="rounded-lg bg-slate-100 p-1.5 text-slate-700"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
              <button
                onClick={() => updateCartQty(item.menuItemId, item.size, 1)}
                className="rounded-lg bg-slate-100 p-1.5 text-slate-700"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Promo / Deal Code (optional)
          </label>
          <input
            value={dealCode}
            onChange={(e) => setDealCode(e.target.value.toUpperCase())}
            placeholder="e.g. WELCOME10"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Kitchen Notes (optional)
          </label>
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Allergies, extra sauce, no onions..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1.5 text-sm">
        <div className="flex justify-between text-slate-600">
          <span>Subtotal</span>
          <span>${subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>Estimated Tax ({taxRate}%)</span>
          <span>${estimatedTax.toFixed(2)}</span>
        </div>
        <div className="flex justify-between font-bold text-slate-900 text-base pt-2 border-t border-slate-100">
          <span>Estimated Total</span>
          <span>${(subtotal + estimatedTax).toFixed(2)}</span>
        </div>
      </div>

      <button
        onClick={placeOrder}
        disabled={submitting}
        className="w-full rounded-2xl bg-orange-600 py-3.5 text-sm font-bold text-white shadow hover:bg-orange-700 disabled:opacity-60"
      >
        {submitting ? 'Placing Order...' : 'Place Order'}
      </button>
    </div>
  );
}
