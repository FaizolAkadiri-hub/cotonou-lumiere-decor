import React, { useState } from 'react';
import { X, Search, PackageCheck, Clock } from 'lucide-react';
import { Language, Order } from '../types';
import { formatFCFA, statusLabels, translations } from '../i18n';

interface OrderTrackerModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
}

const statusColors: Record<string, string> = {
  pending: 'bg-stone-100 text-stone-700 border-stone-300',
  preparing: 'bg-amber-50 text-amber-800 border-amber-300',
  ready: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  out_for_delivery: 'bg-indigo-50 text-indigo-800 border-indigo-300',
  delivered: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  picked_up: 'bg-blue-50 text-blue-800 border-blue-300',
  cancelled: 'bg-red-50 text-red-700 border-red-300',
};

export const OrderTrackerModal: React.FC<OrderTrackerModalProps> = ({ isOpen, onClose, lang }) => {
  const t = translations[lang];
  const [query, setQuery] = useState('CTN-1001');
  const [results, setResults] = useState<Order[] | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(query.trim())}`);
      const data = await res.json();
      setResults(data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 pb-4">
          <h3 className="text-xl font-bold text-stone-900">{t.trackTitle}</h3>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSearch} className="mt-5 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-stone-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.trackPlaceholder}
              className="w-full rounded-xl border border-stone-300 pl-10 pr-4 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 transition"
          >
            {loading ? '...' : t.trackBtn}
          </button>
        </form>

        <div className="mt-5 max-h-80 overflow-y-auto space-y-3">
          {results && results.length === 0 && (
            <p className="rounded-xl bg-stone-50 p-4 text-center text-sm text-stone-500">
              {t.trackNotFound}
            </p>
          )}
          {results &&
            results.map((order) => (
              <div
                key={order.id}
                className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-bold text-stone-900">{order.code}</span>
                    <p className="text-xs text-stone-500">{order.customerName}</p>
                  </div>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                      statusColors[order.status] || ''
                    }`}
                  >
                    {statusLabels[lang][order.status]}
                  </span>
                </div>

                {order.status === 'ready' && (
                  <div className="flex items-center gap-2 rounded-lg bg-emerald-100/80 px-3 py-2 text-xs font-medium text-emerald-900">
                    <PackageCheck className="h-4 w-4 shrink-0" />
                    <span>
                      {lang === 'fr'
                        ? 'Votre commande est prête ! Vous pouvez passer la récupérer au showroom.'
                        : 'Your order is ready! You can come pick it up at the showroom.'}
                    </span>
                  </div>
                )}

                {order.status === 'preparing' && (
                  <div className="flex items-center gap-2 rounded-lg bg-amber-100/80 px-3 py-2 text-xs font-medium text-amber-900">
                    <Clock className="h-4 w-4 shrink-0" />
                    <span>
                      {lang === 'fr'
                        ? 'Nous préparons et vérifions vos articles.'
                        : 'We are currently inspecting and packing your items.'}
                    </span>
                  </div>
                )}

                <div className="text-xs text-stone-600 space-y-1">
                  {order.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>
                        {it.quantity} × {it.name}
                      </span>
                      <span className="font-medium">{formatFCFA(it.price * it.quantity)}</span>
                    </div>
                  ))}
                  {order.deliveryFee ? (
                    <div className="flex justify-between text-amber-800 pt-1">
                      <span>
                        {lang === 'fr' ? 'Livraison' : 'Delivery'} ({order.deliveryZoneName})
                      </span>
                      <span className="font-medium">{formatFCFA(order.deliveryFee)}</span>
                    </div>
                  ) : null}
                </div>

                <div className="flex items-center justify-between border-t border-stone-200 pt-2 text-xs">
                  <span className="flex items-center gap-1 text-stone-500">
                    <Clock className="h-3.5 w-3.5" /> {order.pickupTime}
                  </span>
                  <span className="font-bold text-stone-900">{formatFCFA(order.total)}</span>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};
