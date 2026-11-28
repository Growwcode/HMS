import { useState } from 'react';
import { Wifi, Copy, Bell, Gift, Dices, Check } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function ExtrasPage() {
  const { data } = useAuth();
  const [copied, setCopied] = useState(false);
  const [helpSent, setHelpSent] = useState('');
  const [spinResult, setSpinResult] = useState(null);
  const [spinning, setSpinning] = useState(false);

  const restaurant = data?.restaurant || {};
  const rewards = data?.rewards || [];
  const games = data?.games || [];

  function copyWifi() {
    navigator.clipboard?.writeText(restaurant.wifiPassword || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function sendHelp(type, label) {
    try {
      await api.post('/customer/help', { type, message: label });
      setHelpSent(`Request sent: ${label}`);
      setTimeout(() => setHelpSent(''), 3000);
    } catch {
      setHelpSent('Could not send request');
    }
  }

  function playSpinWheel(game) {
    if (!game?.prizes?.length || spinning) return;
    setSpinning(true);
    setSpinResult(null);
    setTimeout(() => {
      const winner = game.prizes[Math.floor(Math.random() * game.prizes.length)];
      setSpinResult(winner);
      setSpinning(false);
    }, 900);
  }

  return (
    <div className="space-y-5">
      {/* Quick Service Buttons */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="font-bold text-slate-900 text-sm mb-3 flex items-center gap-2">
          <Bell className="w-4 h-4 text-orange-600" />
          Need Assistance?
        </h2>
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => sendHelp('call_waiter', 'Call Waiter')}
            className="rounded-xl bg-orange-50 py-2.5 text-xs font-semibold text-orange-700"
          >
            Call Waiter
          </button>
          <button
            onClick={() => sendHelp('water', 'Need Water')}
            className="rounded-xl bg-blue-50 py-2.5 text-xs font-semibold text-blue-700"
          >
            Need Water
          </button>
          <button
            onClick={() => sendHelp('bill', 'Bring Bill')}
            className="rounded-xl bg-emerald-50 py-2.5 text-xs font-semibold text-emerald-700"
          >
            Bring Bill
          </button>
        </div>
        {helpSent && <p className="mt-2 text-xs text-emerald-600 font-medium">{helpSent}</p>}
      </div>

      {/* Guest Wi-Fi */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="font-bold text-slate-900 text-sm mb-2 flex items-center gap-2">
          <Wifi className="w-4 h-4 text-indigo-600" />
          Free Guest Wi-Fi
        </h2>
        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
          <div>
            <p className="text-slate-500">
              Network: <strong className="text-slate-900">{restaurant.wifiName || 'Guest'}</strong>
            </p>
            <p className="text-slate-500 mt-0.5">
              Password:{' '}
              <strong className="text-slate-900">{restaurant.wifiPassword || 'Ask staff'}</strong>
            </p>
          </div>
          {restaurant.wifiPassword && (
            <button
              onClick={copyWifi}
              className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          )}
        </div>
      </div>

      {/* Rewards */}
      {data?.settings?.enableRewards !== false && rewards.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="font-bold text-slate-900 text-sm mb-3 flex items-center gap-2">
            <Gift className="w-4 h-4 text-amber-600" />
            Rewards & Perks
          </h2>
          <div className="space-y-2">
            {rewards.map((r) => (
              <div
                key={r._id}
                className="flex items-center justify-between rounded-xl bg-amber-50/60 px-3 py-2.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900">{r.title}</p>
                  <p className="text-slate-500">{r.description}</p>
                </div>
                {r.code && (
                  <span className="rounded-lg bg-white px-2 py-1 font-bold text-amber-700 border border-amber-200">
                    {r.code}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Table Games */}
      {data?.settings?.enableGames !== false && games.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="font-bold text-slate-900 text-sm mb-2 flex items-center gap-2">
            <Dices className="w-4 h-4 text-purple-600" />
            {games[0].name}
          </h2>
          <p className="text-xs text-slate-500 mb-3">{games[0].description}</p>
          <button
            onClick={() => playSpinWheel(games[0])}
            disabled={spinning}
            className="w-full rounded-xl bg-purple-600 py-2.5 text-xs font-bold text-white hover:bg-purple-700 disabled:opacity-60"
          >
            {spinning ? 'Spinning...' : 'Spin the Wheel!'}
          </button>
          {spinResult && (
            <div className="mt-3 rounded-xl bg-purple-50 border border-purple-200 p-3 text-center text-xs">
              <p className="font-bold text-purple-900">{spinResult.label}</p>
              {spinResult.discountCode && (
                <p className="mt-1 text-purple-700">
                  Use code <strong>{spinResult.discountCode}</strong> in your cart!
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
