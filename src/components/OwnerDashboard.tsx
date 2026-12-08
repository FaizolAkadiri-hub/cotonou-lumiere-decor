import React, { useEffect, useState } from 'react';
import {
  Package,
  PlusCircle,
  MessageCircle,
  Check,
  Clock,
  Share2,
  Trash2,
  Upload,
  ImagePlus,
  Truck,
  MapPin,
  Wallet,
} from 'lucide-react';
import {
  DeliveryZone,
  Language,
  Order,
  OrderStatus,
  PaymentAccounts,
  PaymentStatus,
  Product,
  ProductCategory,
} from '../types';
import { formatFCFA, statusLabels, translations } from '../i18n';

interface OwnerDashboardProps {
  lang: Language;
  adminToken: string;
  onUnauthorized: () => void;
  products: Product[];
  deliveryZones: DeliveryZone[];
  onRefreshProducts: () => void;
  onRefreshLogistics: () => void;
}

const IMAGE_PRESETS = [
  { label: 'Chandelier Or / Gold', value: '/images/chandelier-gold.jpg' },
  { label: 'Suspensions Verre / Glass', value: '/images/pendant-glass.jpg' },
  { label: 'Applique Murale / Sconce', value: '/images/wall-sconce.jpg' },
  { label: 'Borne Solaire / Solar', value: '/images/solar-garden-light.jpg' },
  { label: 'Carreaux Marbre / Tiles', value: '/images/marble-tiles.jpg' },
  { label: 'Mitigeur / Faucet', value: '/images/faucet-matte.jpg' },
  { label: 'Panneaux 3D / Wall Panels', value: '/images/wall-panels.jpg' },
];

export const OwnerDashboard: React.FC<OwnerDashboardProps> = ({
  lang,
  adminToken,
  onUnauthorized,
  products,
  deliveryZones,
  onRefreshProducts,
  onRefreshLogistics,
}) => {
  const t = translations[lang];

  const authFetch = async (url: string, init: RequestInit = {}) => {
    const res = await fetch(url, {
      ...init,
      headers: {
        ...(init.headers || {}),
        'x-admin-token': adminToken,
      },
    });
    if (res.status === 401) {
      onUnauthorized();
    }
    return res;
  };
  const [tab, setTab] = useState<'orders' | 'products' | 'logistics'>('orders');
  const [zonePrices, setZonePrices] = useState<Record<string, string>>({});
  const [savingZoneId, setSavingZoneId] = useState<string | null>(null);
  const [paymentForm, setPaymentForm] = useState<PaymentAccounts>({
    accountName: 'Éclat & Bâtiment Cotonou',
    mtnMomo: '+229 01 96 41 14 76',
    moovMoney: '+229 96 41 14 76',
    celtiisCash: '+229 01 96 41 14 76',
  });
  const [savingPayment, setSavingPayment] = useState(false);
  const [savedPaymentMsg, setSavedPaymentMsg] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [copiedShare, setCopiedShare] = useState(false);

  // New Product Form State
  const [nameFr, setNameFr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [category, setCategory] = useState<ProductCategory>('lighting');
  const [subcategory, setSubcategory] = useState('');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState('pièce');
  const [stock, setStock] = useState('10');
  const [image, setImage] = useState('/images/chandelier-gold.jpg');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [updatingProductId, setUpdatingProductId] = useState<string | null>(null);
  const [descriptionFr, setDescriptionFr] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);

  const uploadImageFile = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('image', file);
    const res = await authFetch('/api/upload', {
      method: 'POST',
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Upload failed');
    }
    return data.url;
  };

  const handleNewProductImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setUploadingImage(true);
    try {
      const url = await uploadImageFile(file);
      setImage(url);
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : 'Erreur upload');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleReplaceProductImage = async (
    productId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUpdatingProductId(productId);
    try {
      const url = await uploadImageFile(file);
      await authFetch(`/api/products/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: url }),
      });
      onRefreshProducts();
    } finally {
      setUpdatingProductId(null);
    }
  };

  const fetchOrders = async () => {
    setLoadingOrders(true);
    try {
      const res = await authFetch('/api/orders');
      if (!res.ok) return;
      const data = await res.json();
      setOrders(data);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    fetch('/api/store')
      .then((r) => r.json())
      .then((d) => {
        if (d?.paymentAccounts) {
          setPaymentForm(d.paymentAccounts);
        }
      })
      .catch(() => {});
  }, []);

  const updatePaymentStatus = async (orderId: string, paymentStatus: PaymentStatus) => {
    await authFetch(`/api/orders/${orderId}/payment`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentStatus }),
    });
    fetchOrders();
  };

  const savePaymentAccounts = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPayment(true);
    setSavedPaymentMsg(false);
    try {
      await authFetch('/api/store/payment', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paymentForm),
      });
      setSavedPaymentMsg(true);
      setTimeout(() => setSavedPaymentMsg(false), 2500);
    } finally {
      setSavingPayment(false);
    }
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    await authFetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    fetchOrders();
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameFr.trim() || !price) return;
    setSavingProduct(true);
    try {
      await authFetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nameFr,
          nameEn: nameEn || nameFr,
          category,
          subcategory: subcategory || (category === 'lighting' ? 'Luminaires' : 'Matériaux'),
          price: Number(price),
          unit,
          stock: Number(stock) || 10,
          image,
          descriptionFr:
            descriptionFr || 'Nouvel arrivage disponible au showroom de Cotonou.',
          descriptionEn: descriptionFr || 'New arrival available at our Cotonou showroom.',
          isNew: true,
          badge: 'New Arrival',
        }),
      });
      setNameFr('');
      setNameEn('');
      setPrice('');
      setDescriptionFr('');
      onRefreshProducts();
    } finally {
      setSavingProduct(false);
    }
  };

  const toggleProductStock = async (p: Product) => {
    await authFetch(`/api/products/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inStock: !p.inStock }),
    });
    onRefreshProducts();
  };

  const deleteProduct = async (id: string) => {
    await authFetch(`/api/products/${id}`, { method: 'DELETE' });
    onRefreshProducts();
  };

  const shareOnWhatsApp = () => {
    const url = window.location.origin;
    const text =
      lang === 'fr'
        ? `Découvrez nos nouveaux luminaires de luxe et matériaux de construction modernes à Cotonou ! Commandez en ligne et passez retirer votre commande prête en boutique : ${url}`
        : `Discover our new luxury decorative lights and modern construction materials in Cotonou! Order online and pick up when ready: ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2500);
  };

  const saveZonePrice = async (zone: DeliveryZone) => {
    const raw = zonePrices[zone.id];
    const nextPrice = raw !== undefined ? Number(raw) : zone.price;
    if (Number.isNaN(nextPrice) || nextPrice < 0) return;
    setSavingZoneId(zone.id);
    try {
      await authFetch(`/api/logistics/${zone.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price: nextPrice }),
      });
      onRefreshLogistics();
    } finally {
      setSavingZoneId(null);
    }
  };

  const readyCount = orders.filter((o) => o.status === 'ready').length;
  const pendingCount = orders.filter((o) => o.status === 'pending' || o.status === 'preparing').length;

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Header + Quick Share Banner */}
      <div className="mb-8 flex flex-col gap-4 rounded-2xl bg-stone-900 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold">{t.ownerTitle}</h2>
          <p className="mt-1 text-sm text-stone-300">{t.ownerSubtitle}</p>
        </div>

        <button
          onClick={shareOnWhatsApp}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-lg hover:bg-emerald-500 transition"
        >
          <Share2 className="h-4 w-4" />
          {copiedShare
            ? lang === 'fr'
              ? 'Ouverture WhatsApp...'
              : 'Opening WhatsApp...'
            : t.shareShop}
        </button>
      </div>

      {/* Stats */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium text-stone-500">
            {lang === 'fr' ? 'À préparer' : 'Needs Preparation'}
          </p>
          <p className="mt-1 text-2xl font-bold text-amber-700">{pendingCount}</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium text-stone-500">
            {lang === 'fr' ? 'Prêtes pour retrait' : 'Ready for Pickup'}
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{readyCount}</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium text-stone-500">
            {lang === 'fr' ? 'Produits en ligne' : 'Products Online'}
          </p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{products.length}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-2 border-b border-stone-200 pb-3">
        <button
          onClick={() => setTab('orders')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === 'orders'
              ? 'bg-stone-900 text-white'
              : 'bg-white text-stone-600 hover:bg-stone-100'
          }`}
        >
          <Package className="h-4 w-4" />
          {t.tabOrders} ({orders.length})
        </button>
        <button
          onClick={() => setTab('products')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === 'products'
              ? 'bg-stone-900 text-white'
              : 'bg-white text-stone-600 hover:bg-stone-100'
          }`}
        >
          <PlusCircle className="h-4 w-4" />
          {t.tabProducts} ({products.length})
        </button>
        <button
          onClick={() => setTab('logistics')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === 'logistics'
              ? 'bg-stone-900 text-white'
              : 'bg-white text-stone-600 hover:bg-stone-100'
          }`}
        >
          <Truck className="h-4 w-4" />
          {lang === 'fr' ? 'Logistique & Tarifs' : 'Logistics & Rates'}
        </button>
      </div>

      {tab === 'orders' ? (
        <div className="space-y-4">
          {loadingOrders ? (
            <p className="text-sm text-stone-500">Chargement...</p>
          ) : orders.length === 0 ? (
            <p className="rounded-xl bg-white p-8 text-center text-sm text-stone-500 border border-stone-200">
              {lang === 'fr' ? 'Aucune commande pour le moment.' : 'No orders yet.'}
            </p>
          ) : (
            orders.map((order) => {
              const clientWa = `https://wa.me/${order.customerPhone.replace(
                /[^\d]/g,
                ''
              )}?text=${encodeURIComponent(
                lang === 'fr'
                  ? `Bonjour ${order.customerName}, votre commande ${order.code} (${formatFCFA(
                      order.total
                    )}) est PRÊTE pour retrait à notre showroom de Cotonou !`
                  : `Hello ${order.customerName}, your order ${order.code} (${formatFCFA(
                      order.total
                    )}) is READY for pickup at our Cotonou showroom!`
              )}`;

              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-sm font-bold text-amber-900">
                          {order.code}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            order.fulfillmentType === 'delivery'
                              ? 'bg-indigo-100 text-indigo-800'
                              : 'bg-stone-100 text-stone-700'
                          }`}
                        >
                          {order.fulfillmentType === 'delivery' ? (
                            <>
                              <Truck className="h-3 w-3" />{' '}
                              {lang === 'fr' ? 'Livraison' : 'Delivery'}
                            </>
                          ) : (
                            <>{lang === 'fr' ? 'Retrait boutique' : 'Store Pickup'}</>
                          )}
                        </span>
                        <span className="text-sm font-semibold text-stone-900">
                          {order.customerName}
                        </span>
                        <span className="text-xs text-stone-500">{order.customerPhone}</span>
                      </div>
                      {order.fulfillmentType === 'delivery' && order.deliveryAddress && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-indigo-900">
                          <MapPin className="h-3.5 w-3.5 text-indigo-600" />
                          {order.deliveryZoneName} — {order.deliveryAddress}
                        </p>
                      )}
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-stone-600">
                        <Clock className="h-3.5 w-3.5 text-amber-700" />
                        {order.pickupTime}
                      </p>
                      {order.notes && (
                        <p className="mt-1 text-xs italic text-stone-500">“{order.notes}”</p>
                      )}
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="text-lg font-bold text-stone-900">{formatFCFA(order.total)}</p>
                      <div className="mt-1 flex flex-wrap gap-1.5 sm:justify-end">
                        <span className="rounded-full bg-stone-100 px-3 py-0.5 text-xs font-semibold text-stone-700">
                          {statusLabels[lang][order.status]}
                        </span>
                        <span
                          className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                            order.paymentStatus === 'verified'
                              ? 'bg-emerald-100 text-emerald-800'
                              : order.paymentStatus === 'paid_pending_verification'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-stone-100 text-stone-600'
                          }`}
                        >
                          {order.paymentStatus === 'verified'
                            ? lang === 'fr'
                              ? 'Paiement vérifié'
                              : 'Payment Verified'
                            : order.paymentStatus === 'paid_pending_verification'
                            ? lang === 'fr'
                              ? `Payé à vérifier (${order.paymentReference || 'MoMo'})`
                              : `Paid - Verify (${order.paymentReference || 'MoMo'})`
                            : lang === 'fr'
                            ? 'À payer au retrait'
                            : 'Pay at Pickup'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl bg-stone-50 p-3 text-xs text-stone-700 space-y-1">
                    {order.items.map((item, i) => (
                      <div key={i} className="flex justify-between">
                        <span>
                          <strong>{item.quantity}×</strong> {item.name} ({item.unit})
                        </span>
                        <span>{formatFCFA(item.price * item.quantity)}</span>
                      </div>
                    ))}
                    {order.deliveryFee ? (
                      <div className="flex justify-between border-t border-stone-200 pt-1 font-medium text-indigo-900">
                        <span>
                          {lang === 'fr' ? 'Frais de livraison' : 'Delivery fee'} ({order.deliveryZoneName})
                        </span>
                        <span>{formatFCFA(order.deliveryFee)}</span>
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {order.paymentStatus === 'paid_pending_verification' && (
                      <button
                        onClick={() => updatePaymentStatus(order.id, 'verified')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        <Wallet className="h-3.5 w-3.5" />
                        {lang === 'fr' ? 'Confirmer paiement reçu' : 'Verify Payment'}
                      </button>
                    )}
                    {order.status === 'pending' && (
                      <button
                        onClick={() => updateOrderStatus(order.id, 'preparing')}
                        className="rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                      >
                        {lang === 'fr' ? 'Commencer préparation' : 'Start Preparing'}
                      </button>
                    )}
                    {order.fulfillmentType === 'delivery' ? (
                      <>
                        {(order.status === 'pending' || order.status === 'preparing') && (
                          <button
                            onClick={() => updateOrderStatus(order.id, 'out_for_delivery')}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                          >
                            <Truck className="h-3.5 w-3.5" />
                            {lang === 'fr' ? 'Expédier / En livraison' : 'Out for Delivery'}
                          </button>
                        )}
                        {order.status === 'out_for_delivery' && (
                          <button
                            onClick={() => updateOrderStatus(order.id, 'delivered')}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <Check className="h-3.5 w-3.5" />
                            {lang === 'fr' ? 'Marquer Livré' : 'Mark Delivered'}
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        {(order.status === 'pending' || order.status === 'preparing') && (
                          <button
                            onClick={() => updateOrderStatus(order.id, 'ready')}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <Check className="h-3.5 w-3.5" />
                            {lang === 'fr' ? 'Marquer PRÊTE' : 'Mark READY'}
                          </button>
                        )}
                        {order.status === 'ready' && (
                          <button
                            onClick={() => updateOrderStatus(order.id, 'picked_up')}
                            className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                          >
                            {lang === 'fr' ? 'Client a récupéré' : 'Mark Picked Up'}
                          </button>
                        )}
                      </>
                    )}
                    <a
                      href={clientWa}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      {t.notifyWhatsapp}
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : tab === 'products' ? (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Add Product Form */}
          <form
            onSubmit={handleAddProduct}
            className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4 h-fit"
          >
            <h3 className="text-lg font-bold text-stone-900">{t.addProductTitle}</h3>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">
                {lang === 'fr' ? 'Nom du produit (Français) *' : 'Product Name (French) *'}
              </label>
              <input
                type="text"
                required
                value={nameFr}
                onChange={(e) => setNameFr(e.target.value)}
                placeholder="Ex: Lustre Cristal Moderne 80cm"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">
                {lang === 'fr' ? 'Nom en Anglais (optionnel)' : 'Product Name (English)'}
              </label>
              <input
                type="text"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="Ex: Modern Crystal Chandelier 80cm"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-700">
                  {lang === 'fr' ? 'Catégorie' : 'Category'}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ProductCategory)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="lighting">Luminaires / Lighting</option>
                  <option value="materials">Matériaux / Materials</option>
                  <option value="electrical">Électricité & Prises / Electrical</option>
                  <option value="tools">Cadenas & Outils / Padlocks & Tools</option>
                  <option value="toys">Jouets / Toys</option>
                  <option value="other">Autres Articles / Other</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-700">
                  {lang === 'fr' ? 'Prix (FCFA) *' : 'Price (FCFA) *'}
                </label>
                <input
                  type="number"
                  required
                  min={100}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="45000"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-700">
                  {lang === 'fr' ? 'Unité' : 'Unit'}
                </label>
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="pièce, m², set..."
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-700">Stock</label>
                <input
                  type="number"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-stone-700">
                {lang === 'fr' ? 'Photo du produit (Téléverser ou choisir)' : 'Product Photo (Upload or Choose)'}
              </label>
              <div className="mb-2 flex items-center gap-3">
                <img
                  src={image}
                  alt="Preview"
                  className="h-14 w-14 rounded-xl object-cover border border-stone-200 bg-stone-50"
                />
                <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50/60 px-3 py-3 text-xs font-semibold text-amber-900 hover:bg-amber-100/70 transition">
                  <Upload className="h-4 w-4" />
                  <span>
                    {uploadingImage
                      ? lang === 'fr'
                        ? 'Envoi en cours...'
                        : 'Uploading...'
                      : lang === 'fr'
                      ? 'Choisir une photo depuis votre appareil'
                      : 'Upload image from your device'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleNewProductImageUpload}
                    className="hidden"
                  />
                </label>
              </div>
              {uploadError && (
                <p className="mb-2 text-xs text-red-600">{uploadError}</p>
              )}
              <select
                value={IMAGE_PRESETS.some((p) => p.value === image) ? image : ''}
                onChange={(e) => {
                  if (e.target.value) setImage(e.target.value);
                }}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-600"
              >
                <option value="">
                  {lang === 'fr' ? '-- Ou choisir une image par défaut --' : '-- Or pick a preset image --'}
                </option>
                {IMAGE_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-700">
                {lang === 'fr' ? 'Description' : 'Description'}
              </label>
              <textarea
                rows={2}
                value={descriptionFr}
                onChange={(e) => setDescriptionFr(e.target.value)}
                placeholder="Dimensions, couleur, garantie..."
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingProduct}
              className="w-full rounded-xl bg-stone-900 py-3 text-sm font-semibold text-white hover:bg-amber-800 transition"
            >
              {savingProduct
                ? '...'
                : lang === 'fr'
                ? 'Publier en ligne'
                : 'Publish Online'}
            </button>
          </form>

          {/* Existing Products List */}
          <div className="lg:col-span-2 space-y-3">
            {products.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-stone-200 bg-white p-4"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={p.image}
                    alt={p.nameFr}
                    className="h-14 w-14 rounded-lg object-cover border border-stone-200"
                  />
                  <div>
                    <h4 className="text-sm font-semibold text-stone-900">
                      {lang === 'fr' ? p.nameFr : p.nameEn}
                    </h4>
                    <p className="text-xs text-stone-500">
                      {formatFCFA(p.price)} / {p.unit} • {p.subcategory}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition">
                    <ImagePlus className="h-3.5 w-3.5" />
                    <span>
                      {updatingProductId === p.id
                        ? '...'
                        : lang === 'fr'
                        ? 'Changer photo'
                        : 'Change Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleReplaceProductImage(p.id, e)}
                      className="hidden"
                    />
                  </label>
                  <button
                    onClick={() => toggleProductStock(p)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      p.inStock
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-stone-100 text-stone-500 border border-stone-200'
                    }`}
                  >
                    {p.inStock ? t.inStock : t.outOfStock}
                  </button>
                  <button
                    onClick={() => deleteProduct(p.id)}
                    className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-600"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <form
            onSubmit={savePaymentAccounts}
            className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-stone-900">
                  {lang === 'fr'
                    ? 'Comptes de paiement (Mobile Money)'
                    : 'Payment Accounts (Mobile Money)'}
                </h3>
                <p className="mt-0.5 text-xs text-stone-500">
                  {lang === 'fr'
                    ? 'Affiché aux clients dans le panier pour payer avant livraison ou avant retrait.'
                    : 'Shown to customers in the cart for prepaid pickup or required delivery payment.'}
                </p>
              </div>
              {savedPaymentMsg && (
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                  {lang === 'fr' ? 'Enregistré' : 'Saved'}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-700">
                  {lang === 'fr' ? 'Nom du compte' : 'Account Name'}
                </label>
                <input
                  type="text"
                  value={paymentForm.accountName}
                  onChange={(e) =>
                    setPaymentForm((p) => ({ ...p, accountName: e.target.value }))
                  }
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-700">MTN MoMo</label>
                <input
                  type="text"
                  value={paymentForm.mtnMomo}
                  onChange={(e) =>
                    setPaymentForm((p) => ({ ...p, mtnMomo: e.target.value }))
                  }
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-700">Moov Money</label>
                <input
                  type="text"
                  value={paymentForm.moovMoney}
                  onChange={(e) =>
                    setPaymentForm((p) => ({ ...p, moovMoney: e.target.value }))
                  }
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-700">Celtiis Cash</label>
                <input
                  type="text"
                  value={paymentForm.celtiisCash}
                  onChange={(e) =>
                    setPaymentForm((p) => ({ ...p, celtiisCash: e.target.value }))
                  }
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingPayment}
              className="rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-amber-800 transition"
            >
              {savingPayment
                ? '...'
                : lang === 'fr'
                ? 'Enregistrer les comptes'
                : 'Save Payment Accounts'}
            </button>
          </form>

          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <h3 className="text-lg font-bold text-stone-900">
              {lang === 'fr'
                ? 'Tarifs de livraison intégrés (FCFA)'
                : 'Embedded Delivery & Logistics Rates (FCFA)'}
            </h3>
            <p className="mt-1 text-xs text-stone-500">
              {lang === 'fr'
                ? 'Ajustez les frais de transport selon la zone. Ces tarifs s’appliquent automatiquement dans le panier des clients.'
                : 'Adjust shipping fees by zone. These rates apply automatically in the customer checkout.'}
            </p>
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {deliveryZones.map((zone) => (
                <div
                  key={zone.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-stone-200 bg-stone-50/70 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-stone-900">
                        {lang === 'fr' ? zone.nameFr : zone.nameEn}
                      </h4>
                      <span className="text-xs font-semibold text-amber-800">
                        {lang === 'fr' ? zone.etaFr : zone.etaEn}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-stone-600">
                      {lang === 'fr' ? zone.areasFr : zone.areasEn}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={
                        zonePrices[zone.id] !== undefined
                          ? zonePrices[zone.id]
                          : String(zone.price)
                      }
                      onChange={(e) =>
                        setZonePrices((prev) => ({ ...prev, [zone.id]: e.target.value }))
                      }
                      className="w-36 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-stone-900"
                    />
                    <span className="text-xs font-medium text-stone-500">FCFA</span>
                    <button
                      onClick={() => saveZonePrice(zone)}
                      disabled={savingZoneId === zone.id}
                      className="ml-auto rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800 transition"
                    >
                      {savingZoneId === zone.id
                        ? '...'
                        : lang === 'fr'
                        ? 'Enregistrer'
                        : 'Save'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
