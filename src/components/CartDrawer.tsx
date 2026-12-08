import React, { useEffect, useState } from 'react';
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
  Wallet,
  Copy,
  Check,
} from 'lucide-react';
import {
  CartItem,
  DeliveryZone,
  Language,
  Order,
  PaymentAccounts,
  PaymentMethod,
  PaymentTiming,
} from '../types';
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
  paymentAccounts?: PaymentAccounts;
}

const DEFAULT_ACCOUNTS: PaymentAccounts = {
  accountName: 'Éclat & Bâtiment Cotonou',
  mtnMomo: '+229 01 96 41 14 76',
  moovMoney: '+229 96 41 14 76',
  celtiisCash: '+229 01 96 41 14 76',
};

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
  paymentAccounts,
}) => {
  const t = translations[lang];
  const accounts = paymentAccounts || DEFAULT_ACCOUNTS;

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('+229 ');
  const [fulfillmentType, setFulfillmentType] = useState<'pickup' | 'delivery'>('pickup');
  const deliveryOptions = deliveryZones.filter((z) => z.type === 'delivery' && z.active);
  const [selectedZoneId, setSelectedZoneId] = useState<string>('zone-cotonou');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [pickupTime, setPickupTime] = useState(
    lang === 'fr' ? 'Aujourd’hui, 16h00 - 18h00' : 'Today, 4:00 PM - 6:00 PM'
  );
  const [paymentTiming, setPaymentTiming] = useState<PaymentTiming>('pay_on_pickup');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('mtn_momo');
  const [paymentReference, setPaymentReference] = useState('');
  const [copiedNum, setCopiedNum] = useState(false);

  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  // Enforce: delivery orders MUST pay before placing the order
  useEffect(() => {
    if (fulfillmentType === 'delivery' && paymentTiming !== 'pay_now') {
      setPaymentTiming('pay_now');
    }
  }, [fulfillmentType, paymentTiming]);

  if (!isOpen) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const activeDeliveryZone =
    deliveryOptions.find((z) => z.id === selectedZoneId) || deliveryOptions[0];
  const deliveryFee =
    fulfillmentType === 'delivery' && activeDeliveryZone ? activeDeliveryZone.price : 0;
  const total = subtotal + deliveryFee;

  const activeAccountNumber =
    paymentMethod === 'moov_money'
      ? accounts.moovMoney
      : paymentMethod === 'celtiis_cash'
      ? accounts.celtiisCash
      : accounts.mtnMomo;

  const copyAccount = () => {
    navigator.clipboard?.writeText(activeAccountNumber.replace(/\s+/g, ''));
    setCopiedNum(true);
    setTimeout(() => setCopiedNum(false), 2000);
  };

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
    const mustPayNow = fulfillmentType === 'delivery' || paymentTiming === 'pay_now';
    if (mustPayNow && !paymentReference.trim()) {
      setError(
        lang === 'fr'
          ? 'Veuillez effectuer le paiement sur notre compte et saisir la référence / numéro payeur.'
          : 'Please pay to our account above and enter your transaction reference / sender number.'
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
          paymentTiming: mustPayNow ? 'pay_now' : 'pay_on_pickup',
          paymentMethod: mustPayNow ? paymentMethod : 'cash_at_pickup',
          paymentReference: mustPayNow ? paymentReference.trim() : '',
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
      setPaymentReference('');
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
            ? `Bonjour ! Commande ${confirmedOrder.code} (${formatFCFA(
                confirmedOrder.total
              )}, livraison incluse). Paiement envoyé (Réf: ${
                confirmedOrder.paymentReference
              }). Adresse: ${confirmedOrder.deliveryAddress}.`
            : `Hello! Order ${confirmedOrder.code} (${formatFCFA(
                confirmedOrder.total
              )}, delivery included). Payment sent (Ref: ${
                confirmedOrder.paymentReference
              }). Address: ${confirmedOrder.deliveryAddress}.`
          : lang === 'fr'
          ? `Bonjour ! Commande ${confirmedOrder.code} (${formatFCFA(
              confirmedOrder.total
            )}) pour retrait (${confirmedOrder.pickupTime}). Paiement: ${
              confirmedOrder.paymentTiming === 'pay_now'
                ? `Payé d'avance (Réf: ${confirmedOrder.paymentReference})`
                : 'À payer au retrait'
            }.`
          : `Hello! Order ${confirmedOrder.code} (${formatFCFA(
              confirmedOrder.total
            )}) for pickup (${confirmedOrder.pickupTime}). Payment: ${
              confirmedOrder.paymentTiming === 'pay_now'
                ? `Prepaid (Ref: ${confirmedOrder.paymentReference})`
                : 'Pay at pickup'
            }.`
      )}`
    : '#';

  const mustPayNow = fulfillmentType === 'delivery' || paymentTiming === 'pay_now';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
          <h3 className="text-lg font-semibold text-stone-900">
            {lang === 'fr' ? 'Panier & Paiement' : 'Cart & Payment'}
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
                      ? 'Paiement enregistré pour vérification. Nous préparons votre livraison.'
                      : 'Payment recorded for verification. We are preparing your delivery.'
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
                  {formatFCFA(confirmedOrder.total)} •{' '}
                  {confirmedOrder.paymentTiming === 'pay_now'
                    ? lang === 'fr'
                      ? `Payé (Réf: ${confirmedOrder.paymentReference})`
                      : `Paid (Ref: ${confirmedOrder.paymentReference})`
                    : lang === 'fr'
                    ? 'À payer au retrait'
                    : 'Pay on pickup'}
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
              {/* Cart Items */}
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
                  {lang === 'fr' ? '1. Mode de réception' : '1. Pickup or Delivery'}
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
              </div>

              {/* Payment Account & Method Section */}
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-amber-800" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-950">
                    {lang === 'fr' ? '2. Compte & Mode de paiement' : '2. Payment Account & Method'}
                  </h4>
                </div>

                {fulfillmentType === 'pickup' ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentTiming('pay_now')}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        paymentTiming === 'pay_now'
                          ? 'border-stone-900 bg-stone-900 text-white'
                          : 'border-stone-200 bg-white text-stone-700'
                      }`}
                    >
                      {lang === 'fr' ? 'Payer maintenant' : 'Pay Before Coming'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentTiming('pay_on_pickup')}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        paymentTiming === 'pay_on_pickup'
                          ? 'border-stone-900 bg-stone-900 text-white'
                          : 'border-stone-200 bg-white text-stone-700'
                      }`}
                    >
                      {lang === 'fr' ? 'Payer au retrait' : 'Pay at Pickup'}
                    </button>
                  </div>
                ) : (
                  <p className="rounded-lg bg-amber-100/90 px-3 py-2 text-xs font-semibold text-amber-950">
                    {lang === 'fr'
                      ? 'Livraison : le paiement est obligatoire avant de valider la commande.'
                      : 'Delivery: payment is required before placing your order.'}
                  </p>
                )}

                {/* Always show the store payment account details clearly */}
                <div className="rounded-xl bg-white p-3.5 border border-amber-200/80 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-stone-500">
                      {lang === 'fr' ? 'Titulaire' : 'Account Name'}:
                    </span>
                    <span className="font-bold text-stone-900">{accounts.accountName}</span>
                  </div>

                  {mustPayNow && (
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('mtn_momo')}
                        className={`rounded-lg py-1.5 text-[11px] font-bold border ${
                          paymentMethod === 'mtn_momo'
                            ? 'bg-amber-400 border-amber-500 text-stone-950'
                            : 'bg-stone-50 border-stone-200 text-stone-700'
                        }`}
                      >
                        MTN MoMo
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('moov_money')}
                        className={`rounded-lg py-1.5 text-[11px] font-bold border ${
                          paymentMethod === 'moov_money'
                            ? 'bg-sky-600 border-sky-700 text-white'
                            : 'bg-stone-50 border-stone-200 text-stone-700'
                        }`}
                      >
                        Moov Money
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('celtiis_cash')}
                        className={`rounded-lg py-1.5 text-[11px] font-bold border ${
                          paymentMethod === 'celtiis_cash'
                            ? 'bg-emerald-600 border-emerald-700 text-white'
                            : 'bg-stone-50 border-stone-200 text-stone-700'
                        }`}
                      >
                        Celtiis Cash
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between rounded-lg bg-stone-50 px-3 py-2 border border-stone-200">
                    <div>
                      <p className="text-[11px] text-stone-500">
                        {lang === 'fr' ? 'Numéro de paiement' : 'Payment Number'}
                      </p>
                      <p className="text-sm font-bold text-stone-900">{activeAccountNumber}</p>
                    </div>
                    <button
                      type="button"
                      onClick={copyAccount}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 hover:bg-stone-100"
                    >
                      {copiedNum ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          {lang === 'fr' ? 'Copié' : 'Copied'}
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          {lang === 'fr' ? 'Copier' : 'Copy'}
                        </>
                      )}
                    </button>
                  </div>

                  {mustPayNow ? (
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-stone-700">
                        {lang === 'fr'
                          ? `Référence SMS / Numéro payeur (${formatFCFA(total)}) *`
                          : `Transaction ID / Sender Phone (${formatFCFA(total)}) *`}
                      </label>
                      <input
                        type="text"
                        required
                        value={paymentReference}
                        onChange={(e) => setPaymentReference(e.target.value)}
                        placeholder={
                          lang === 'fr'
                            ? 'Ex: ID 4829104 ou +229 97...'
                            : 'Ex: Txn ID 4829104 or +229 97...'
                        }
                        className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs focus:border-amber-600 focus:outline-none"
                      />
                    </div>
                  ) : (
                    <p className="text-[11px] text-stone-500">
                      {lang === 'fr'
                        ? 'Vous pouvez payer d’avance sur ce numéro ou payer en espèces / Mobile Money à votre arrivée.'
                        : 'You can pay ahead to this number, or pay cash / Mobile Money when you arrive.'}
                    </p>
                  )}
                </div>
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
                  {submitting ? '...' : `${t.placeOrder} (${formatFCFA(total)})`}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
