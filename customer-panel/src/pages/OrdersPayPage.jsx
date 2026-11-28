import { useState } from 'react';
import { CheckCircle2, CreditCard, Star } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../hooks/useSocket';
import { ErrorBanner } from '../components/UI';

const statusLabels = {
  pending_waiter: 'Waiting for Waiter',
  sent_to_kitchen: 'Sent to Kitchen',
  preparing: 'Being Prepared',
  ready: 'Ready to Serve!',
  served: 'Served',
  completed: 'Completed',
};

export default function OrdersPayPage() {
  const { data, setData, loadBootstrap } = useAuth();
  const [payingOrderId, setPayingOrderId] = useState(null);
  const [splitCount, setSplitCount] = useState(1);
  const [tipPct, setTipPct] = useState(15);
  const [method, setMethod] = useState('card');
  const [email, setEmail] = useState('');
  const [paySuccess, setPaySuccess] = useState('');
  const [error, setError] = useState('');

  // Review state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewSent, setReviewSent] = useState(false);

  useSocket({
    'order:updated': (updatedOrder) => {
      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          orders: prev.orders.map((o) => (o._id === updatedOrder._id ? updatedOrder : o)),
        };
      });
    },
  });

  const orders = data?.orders || [];
  const tipOptions = data?.settings?.tipOptions || [10, 15, 20];

  async function handlePay(order) {
    setError('');
    setPaySuccess('');
    const remaining = Math.max(0, order.total - (order.paidAmount || 0));
    const shareAmount = Number((remaining / splitCount).toFixed(2));
    const tipAmount = Number(((shareAmount * tipPct) / 100).toFixed(2));

    try {
      await api.post('/customer/pay', {
        orderId: order._id,
        amount: shareAmount,
        tip: tipAmount,
        splitCount,
        method,
        customerEmail: email,
      });
      setPaySuccess(
        `Paid $${(shareAmount + tipAmount).toFixed(2)}${
          email ? ` · Receipt sent to ${email}` : ''
        }`
      );
      setPayingOrderId(null);
      await loadBootstrap();
    } catch (err) {
      setError(err.response?.data?.error || 'Payment failed');
    }
  }

  async function submitReview(e) {
    e.preventDefault();
    try {
      await api.post('/customer/reviews', { rating, comment });
      setReviewSent(true);
      setComment('');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not submit review');
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-bold text-slate-900">Your Orders & Bill</h2>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {paySuccess && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {paySuccess}
        </div>
      )}

      {orders.length === 0 ? (
        <p className="text-sm text-slate-500">No orders placed at this table yet.</p>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const remaining = Math.max(0, order.total - (order.paidAmount || 0));
            const isPaying = payingOrderId === order._id;

            return (
              <div
                key={order._id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-900 text-sm">#{order.orderNumber}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(order.placedAt || order.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                    {statusLabels[order.status] || order.status}
                  </span>
                </div>

                <div className="space-y-1 border-t border-slate-100 pt-2 text-xs text-slate-700">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>
                        {item.quantity}x {item.name} {item.size ? `(${item.size})` : ''}
                      </span>
                      <span>${(item.unitPrice * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-sm font-bold text-slate-900">
                  <span>Total: ${Number(order.total).toFixed(2)}</span>
                  {order.paymentStatus === 'paid' ? (
                    <span className="text-xs font-semibold text-emerald-600">Paid</span>
                  ) : (
                    <button
                      onClick={() => setPayingOrderId(isPaying ? null : order._id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      Pay (${remaining.toFixed(2)} left)
                    </button>
                  )}
                </div>

                {isPaying && (
                  <div className="rounded-xl bg-slate-50 p-3.5 space-y-3 border border-slate-200">
                    {data?.settings?.allowSplitBill !== false && (
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Split Bill Between
                        </label>
                        <div className="flex gap-2">
                          {[1, 2, 3, 4].map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => setSplitCount(n)}
                              className={`flex-1 rounded-lg py-1.5 text-xs font-semibold border ${
                                splitCount === n
                                  ? 'bg-orange-600 text-white border-orange-600'
                                  : 'bg-white text-slate-700 border-slate-200'
                              }`}
                            >
                              {n === 1 ? 'Full' : `1/${n}`}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Tip</label>
                      <div className="flex gap-2">
                        {[0, ...tipOptions].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setTipPct(pct)}
                            className={`flex-1 rounded-lg py-1.5 text-xs font-semibold border ${
                              tipPct === pct
                                ? 'bg-orange-600 text-white border-orange-600'
                                : 'bg-white text-slate-700 border-slate-200'
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={method}
                        onChange={(e) => setMethod(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                      >
                        <option value="card">Card</option>
                        <option value="upi">UPI / Wallet</option>
                        <option value="online">Online</option>
                      </select>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email for receipt"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                      />
                    </div>

                    <button
                      onClick={() => handlePay(order)}
                      className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      Confirm & Pay $
                      {((remaining / splitCount) * (1 + tipPct / 100)).toFixed(2)}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Leave a Review */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="font-bold text-slate-900 text-sm mb-2">How was your experience?</h3>
        {reviewSent ? (
          <p className="text-xs text-emerald-600 font-medium">
            Thank you for your feedback!
          </p>
        ) : (
          <form onSubmit={submitReview} className="space-y-3">
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`p-1 ${star <= rating ? 'text-amber-400' : 'text-slate-300'}`}
                >
                  <Star className="w-6 h-6 fill-current" />
                </button>
              ))}
            </div>
            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell us what you loved..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white"
            >
              Submit Review
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
