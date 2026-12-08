import React, { useState } from 'react';
import {
  X,
  Trash2,
  Plus,
  Minus,
  CheckCircle2,
  MapPin,
  Clock,
  MessageCircle,
  Truck,
  Store,
} from 'lucide-react';
import { CartItem, DeliveryZone, Language, Order } from '../types';
import { formatFCFA, translations } from '../i18n';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  cart: CartItem[];
  deliveryZones: DeliveryZone[];
  onUpdateQty: (productId: string, delta: number) => void;
  onRemove: (productId: string) => void;
  onClearCart: () => void;
  storeAddress: string;
  storeWhatsapp: string;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  lang,
  cart,
  deliveryZones,
  onUpdateQty,
  onRemove,
  onClearCart,
  storeAddress,
  storeWhatsapp,
}) => {
  const t = translations[lang];
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('+229 ');
  const [fulfillmentType, setFulfillmentType] = useState<'pickup' | 'delivery'>('pickup');
  const deliveryOptions = deliveryZones.filter((z) => z.type === 'delivery' && z.active);
  const [selectedZoneId, setSelectedZoneId] = useState<string>('zone-cotonou');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [pickupTime, setPickupTime] = useState(
    lang === 'fr' ? 'Aujourd’hui, 16h00 - 18h00' : 'Today, 4:00 PM - 6:00 PM'
  );
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  if (!isOpen) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const activeDeliveryZone =
    deliveryOptions.find((z) => z.id === selectedZoneId) || deliveryOptions[0];
  const deliveryFee =
    fulfillmentType === 'delivery' && activeDeliveryZone ? activeDeliveryZone.price : 0;
  const total = subtotal + deliveryFee;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!customerName.trim() || customerPhone.trim().length < 6) {
      setError(
        lang === 'fr'
          ? 'Veuillez entrer votre nom et un numéro WhatsApp/téléphone valide.'
          : 'Please enter your full name and a valid phone/WhatsApp number.'
      );
      return;
    }
    if (fulfillmentType === 'delivery' && !deliveryAddress.trim()) {
      setError(
        lang === 'fr'
          ? 'Veuillez indiquer votre quartier / adresse de livraison.'
          : 'Please enter your delivery neighborhood / address.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          fulfillmentType,
          deliveryZoneId: activeDeliveryZone?.id,
          deliveryAddress: fulfillmentType === 'delivery' ? deliveryAddress : storeAddress,
          pickupTime,
          pickupArea: storeAddress,
          notes,
          items: cart.map((c) => ({
            productId: c.product.id,
            quantity: c.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to place order');
      }
      setConfirmedOrder(data);
      onClearCart();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur réseau');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setConfirmedOrder(null);
    setError('');
    onClose();
  };

  const whatsappUrl = confirmedOrder
    ? `https://wa.me/${storeWhatsapp.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
        confirmedOrder.fulfillmentType === 'delivery'
          ? lang === 'fr'
            ? `Bonjour ! Je viens de passer la commande ${confirmedOrder.code} (${formatFCFA(
                confirmedOrder.total
              )}, livraison incluse) vers : ${confirmedOrder.deliveryAddress}.`
            : `Hello! I just placed delivery order ${confirmedOrder.code} (${formatFCFA(
                confirmedOrder.total
              )}, delivery included) to: ${confirmedOrder.deliveryAddress}.`
          : lang === 'fr'
          ? `Bonjour ! Je viens de passer la commande ${confirmedOrder.code} (${formatFCFA(
              confirmedOrder.total
            )}) pour retrait à ${confirmedOrder.pickupTime}.`
          : `Hello! I just placed pickup order ${confirmedOrder.code} (${formatFCFA(
              confirmedOrder.total
            )}) for ${confirmedOrder.pickupTime}.`
      )}`
    : '#';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
          <h3 className="text-lg font-semibold text-stone-900">
            {lang === 'fr' ? 'Votre Panier & Livraison' : 'Your Cart & Delivery'}
          </h3>
          <button
            onClick={handleClose}
            className="rounded-full p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {confirmedOrder ? (
            <div className="space-y-5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <div>
                <h4 className="text-xl font-bold text-stone-900">{t.orderSuccessTitle}</h4>
                <p className="mt-1 text-sm text-stone-600">
                  {confirmedOrder.fulfillmentType === 'delivery'
                    ? lang === 'fr'
                      ? 'Notre service de livraison préparera votre colis et vous contactera avant le départ.'
                      : 'Our delivery team is preparing your order and will contact you before dispatch.'
                    : t.orderSuccessDesc}
                </p>
              </div>
              <div className="rounded-xl bg-white p-4 shadow-xs border border-emerald-100">
                <span className="text-xs font-medium uppercase tracking-wider text-stone-500">
                  {t.orderCode}
                </span>
                <p className="mt-1 text-3xl font-bold tracking-widest text-amber-700">
                  {confirmedOrder.code}
                </p>
                <p className="mt-1 text-xs font-semibold text-stone-700">
                  {formatFCFA(confirmedOrder.total)}
                </p>
              </div>
              <div className="space-y-2 text-left text-sm text-stone-700">
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <span>
                    {confirmedOrder.fulfillmentType === 'delivery'
                      ? `${confirmedOrder.deliveryZoneName} — ${confirmedOrder.deliveryAddress}`
                      : confirmedOrder.pickupArea}
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <span>{confirmedOrder.pickupTime}</span>
                </div>
              </div>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 transition"
              >
                <MessageCircle className="h-4 w-4" />
                {lang === 'fr' ? 'Envoyer sur WhatsApp' : 'Confirm via WhatsApp'}
              </a>
              <button
                onClick={handleClose}
                className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
              >
                {lang === 'fr' ? 'Continuer mes achats' : 'Continue Shopping'}
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center text-stone-500">
              <p className="max-w-xs text-sm">{t.cartEmpty}</p>
            </div>
          ) : (
            <div className="space-y-6">
              <ul className="divide-y divide-stone-100">
                {cart.map(({ product, quantity }) => (
                  <li key={product.id} className="flex gap-4 py-4">
                    <img
                      src={product.image}
                      alt={lang === 'fr' ? product.nameFr : product.nameEn}
                      className="h-18 w-18 rounded-xl object-cover border border-stone-200"
                    />
                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <h4 className="text-sm font-semibold text-stone-900 line-clamp-1">
                          {lang === 'fr' ? product.nameFr : product.nameEn}
                        </h4>
                        <p className="text-xs text-amber-800 font-medium mt-0.5">
                          {formatFCFA(product.price)} / {product.unit}
                        </p>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-stone-200 bg-stone-50">
                          <button
                            onClick={() => onUpdateQty(product.id, -1)}
                            className="p-1.5 text-stone-600 hover:text-stone-900"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-semibold">{quantity}</span>
                          <button
                            onClick={() => onUpdateQty(product.id, 1)}
                            className="p-1.5 text-stone-600 hover:text-stone-900"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <button
                          onClick={() => onRemove(product.id)}
                          className="text-stone-400 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Fulfillment Mode Selector */}
              <div className="space-y-2.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-800">
                  {lang === 'fr' ? 'Mode de réception' : 'Pickup or Delivery'}
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setFulfillmentType('pickup')}
                    className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                      fulfillmentType === 'pickup'
                        ? 'border-stone-900 bg-stone-900 text-white'
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <Store className="h-4 w-4 text-amber-400" />
                      <span className="text-[11px] font-bold">0 FCFA</span>
                    </div>
                    <span className="text-xs font-semibold">
                      {lang === 'fr' ? 'Retrait boutique' : 'Store Pickup'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFulfillmentType('delivery')}
                    className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                      fulfillmentType === 'delivery'
                        ? 'border-amber-700 bg-amber-700 text-white'
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <Truck className="h-4 w-4" />
                      <span className="text-[11px] font-bold">
                        {activeDeliveryZone ? formatFCFA(activeDeliveryZone.price) : 'Livraison'}
                      </span>
                    </div>
                    <span className="text-xs font-semibold">
                      {lang === 'fr' ? 'Livraison chez vous' : 'Doorstep Delivery'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Price Summary */}
              <div className="rounded-xl bg-stone-50 p-4 border border-stone-200 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-stone-600">
                  <span>{lang === 'fr' ? 'Sous-total articles' : 'Items Subtotal'}</span>
                  <span>{formatFCFA(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-stone-600">
                  <span>{lang === 'fr' ? 'Frais de livraison' : 'Delivery / Logistics'}</span>
                  <span className="font-semibold text-stone-800">
                    {deliveryFee === 0
                      ? lang === 'fr'
                        ? 'Gratuit (0 FCFA)'
                        : 'Free (0 FCFA)'
                      : formatFCFA(deliveryFee)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-stone-200 pt-2 text-base font-bold text-stone-900">
                  <span>{t.total}</span>
                  <span className="text-amber-800">{formatFCFA(total)}</span>
                </div>
                <p className="pt-0.5 text-[11px] text-stone-500">
                  {lang === 'fr'
                    ? 'Paiement à la livraison ou au retrait (Espèces, MTN MoMo, Moov Money)'
                    : 'Pay on delivery or pickup (Cash, MTN MoMo, Moov Money)'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <h4 className="text-sm font-bold uppercase tracking-wider text-stone-800">
                  {t.checkoutTitle}
                </h4>
                {error && (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {error}
                  </p>
                )}
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-700">
                    {t.fullName} *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ex: Jean-Luc Dossou"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-700">
                    {t.phone} *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+229 97 00 00 00"
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
                  />
                </div>

                {fulfillmentType === 'delivery' ? (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-stone-700">
                        {lang === 'fr' ? 'Zone de livraison / Ville *' : 'Delivery Zone / City *'}
                      </label>
                      <select
                        value={selectedZoneId}
                        onChange={(e) => setSelectedZoneId(e.target.value)}
                        className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
                      >
                        {deliveryOptions.map((z) => (
                          <option key={z.id} value={z.id}>
                            {lang === 'fr' ? z.nameFr : z.nameEn} — {formatFCFA(z.price)} (
                            {lang === 'fr' ? z.etaFr : z.etaEn})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-stone-700">
                        {lang === 'fr'
                          ? 'Adresse précise / Quartier / Repère *'
                          : 'Exact Address / Neighborhood / Landmark *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder={
                          lang === 'fr'
                            ? 'Ex: Calavi Arconville, maison portail gris, ou Parakou'
                            : 'Ex: Fidjrosse, near pharmacy, or Parakou'
                        }
                        className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
                      />
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-700">
                      {t.pickupTime}
                    </label>
                    <select
                      value={pickupTime}
                      onChange={(e) => setPickupTime(e.target.value)}
                      className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
                    >
                      <option value={lang === 'fr' ? 'Dès que prêt (Aujourd’hui)' : 'As soon as ready (Today)'}>
                        {lang === 'fr' ? 'Dès que prêt (Aujourd’hui)' : 'As soon as ready (Today)'}
                      </option>
                      <option value={lang === 'fr' ? 'Aujourd’hui, 16h00 - 18h00' : 'Today, 4:00 PM - 6:00 PM'}>
                        {lang === 'fr' ? 'Aujourd’hui, 16h00 - 18h00' : 'Today, 4:00 PM - 6:00 PM'}
                      </option>
                      <option value={lang === 'fr' ? 'Demain matin, 09h00 - 12h00' : 'Tomorrow morning, 9:00 AM - 12:00 PM'}>
                        {lang === 'fr' ? 'Demain matin, 09h00 - 12h00' : 'Tomorrow morning, 9:00 AM - 12:00 PM'}
                      </option>
                      <option value={lang === 'fr' ? 'Demain après-midi, 14h00 - 18h00' : 'Tomorrow afternoon, 2:00 PM - 6:00 PM'}>
                        {lang === 'fr' ? 'Demain après-midi, 14h00 - 18h00' : 'Tomorrow afternoon, 2:00 PM - 6:00 PM'}
                      </option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-700">{t.notes}</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={
                      lang === 'fr'
                        ? 'Ex: Appeler en arrivant, ou tester les ampoules'
                        : 'Ex: Call on arrival, or test the bulbs'
                    }
                    className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:border-amber-600 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-stone-900 py-3.5 text-sm font-semibold text-white shadow-md hover:bg-amber-800 transition disabled:opacity-50"
                >
                  {submitting
                    ? '...'
                    : `${t.placeOrder} (${formatFCFA(total)})`}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
