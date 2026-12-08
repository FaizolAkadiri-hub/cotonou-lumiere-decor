import React, { useEffect, useState } from 'react';
import {
  ShoppingBag,
  Search,
  MapPin,
  Store,
  ClipboardCheck,
  Lightbulb,
  Hammer,
  Phone,
  Clock,
  Globe,
  Plus,
  MessageCircle,
  Truck,
  Gamepad2,
  Package,
  Download,
  Zap,
  Wrench,
} from 'lucide-react';
import { CartItem, DeliveryZone, Language, Product, ProductCategory, StoreInfo } from './types';
import { formatFCFA, translations } from './i18n';
import { CartDrawer } from './components/CartDrawer';
import { OrderTrackerModal } from './components/OrderTrackerModal';

export default function App() {
  const [lang, setLang] = useState<Language>('fr');
  const [products, setProducts] = useState<Product[]>([]);
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>([]);
  const [storeInfo, setStoreInfo] = useState<StoreInfo>({
    name: 'Éclat & Bâtiment Cotonou',
    address: 'Cotonou, Bénin',
    phone: '+229 01 96 41 14 76',
    whatsapp: '+229 96 41 14 76',
    hours: 'Lun - Sam: 08h30 - 19h00',
  });
  const [category, setCategory] = useState<'all' | ProductCategory>('all');
  const [onlyNew, setOnlyNew] = useState(false);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isTrackerOpen, setIsTrackerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [installPrompt, setInstallPrompt] = useState<Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> } | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> });
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const t = translations[lang];

  const loadProducts = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/products');
      const data = await res.json();
      setProducts(data);
    } finally {
      setLoading(false);
    }
  };

  const loadLogistics = async () => {
    try {
      const res = await fetch('/api/logistics');
      const data = await res.json();
      setDeliveryZones(data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadProducts();
    loadLogistics();
    fetch('/api/store')
      .then((r) => r.json())
      .then((d) => setStoreInfo(d))
      .catch(() => {});
  }, []);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.product.id === productId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const removeItem = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const filteredProducts = products.filter((p) => {
    if (category !== 'all' && p.category !== category) return false;
    if (onlyNew && !p.isNew) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        p.nameFr.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.subcategory.toLowerCase().includes(q) ||
        p.descriptionFr.toLowerCase().includes(q) ||
        p.descriptionEn.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#1E1B18]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <a href="/" className="flex items-center gap-3 text-left">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-900 text-amber-400">
              <Lightbulb className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-stone-900 leading-none">
                {t.brand}
              </h1>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-stone-500">
                <MapPin className="h-3 w-3 text-amber-700" /> {t.locationBadge}
              </p>
            </div>
          </a>

          <div className="flex items-center gap-2 sm:gap-3">
            {installPrompt && (
              <button
                onClick={handleInstallClick}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-500 transition"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {lang === 'fr' ? 'Installer l’app' : 'Install App'}
                </span>
              </button>
            )}
            <button
              onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100"
              title="Switch Language"
            >
              <Globe className="h-3.5 w-3.5" />
              {lang === 'fr' ? 'EN' : 'FR'}
            </button>

            <button
              onClick={() => setIsTrackerOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              <ClipboardCheck className="h-4 w-4 text-amber-700" />
              {t.navTrack}
            </button>

            <button
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex items-center gap-2 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800 transition"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">{lang === 'fr' ? 'Panier' : 'Cart'}</span>
              {cartCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-[11px] font-bold text-stone-950">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-stone-950 text-white">
          <img
            src="/images/hero-showroom.jpg"
            alt="Showroom Cotonou"
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-stone-950 via-stone-950/80 to-stone-950/35" />

          <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
            <div className="max-w-2xl space-y-5">
              <h2 className="text-4xl font-bold tracking-tight sm:text-5xl leading-tight">
                {t.heroTitle}
              </h2>
              <p className="text-base text-stone-200 leading-relaxed">{t.heroSubtitle}</p>
              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href="#catalog"
                  className="rounded-xl bg-amber-600 px-6 py-3 text-sm font-semibold text-white hover:bg-amber-500 transition"
                >
                  {t.heroCta}
                </a>
                <a
                  href="#logistics"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 transition"
                >
                  <Truck className="h-4 w-4 text-amber-300" />
                  {t.logisticsNav}
                </a>
                <button
                  onClick={() => setIsTrackerOpen(true)}
                  className="rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 transition sm:hidden"
                >
                  {t.navTrack}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Step Summary */}
        <section className="border-b border-stone-200 bg-white">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-7 sm:grid-cols-3 sm:px-6">
            <div className="flex items-start gap-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-800 font-bold text-sm">
                1
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900">{t.howStep1Title}</h3>
                <p className="mt-0.5 text-xs text-stone-600">{t.howStep1Desc}</p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-800 font-bold text-sm">
                2
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900">{t.howStep2Title}</h3>
                <p className="mt-0.5 text-xs text-stone-600">{t.howStep2Desc}</p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-800 font-bold text-sm">
                3
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900">{t.howStep3Title}</h3>
                <p className="mt-0.5 text-xs text-stone-600">{t.howStep3Desc}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Catalog Section */}
        <section id="catalog" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setCategory('all')}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  category === 'all'
                    ? 'bg-stone-900 text-white'
                    : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
                }`}
              >
                {t.filterAll}
              </button>
              <button
                onClick={() => setCategory('lighting')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  category === 'lighting'
                    ? 'bg-stone-900 text-white'
                    : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
                }`}
              >
                <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                {t.filterLighting}
              </button>
              <button
                onClick={() => setCategory('materials')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  category === 'materials'
                    ? 'bg-stone-900 text-white'
                    : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
                }`}
              >
                <Hammer className="h-3.5 w-3.5 text-amber-600" />
                {t.filterMaterials}
              </button>
              <button
                onClick={() => setCategory('electrical')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  category === 'electrical'
                    ? 'bg-stone-900 text-white'
                    : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
                }`}
              >
                <Zap className="h-3.5 w-3.5 text-yellow-600" />
                {t.filterElectrical}
              </button>
              <button
                onClick={() => setCategory('tools')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  category === 'tools'
                    ? 'bg-stone-900 text-white'
                    : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
                }`}
              >
                <Wrench className="h-3.5 w-3.5 text-stone-600" />
                {t.filterTools}
              </button>
              <button
                onClick={() => setCategory('toys')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  category === 'toys'
                    ? 'bg-stone-900 text-white'
                    : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
                }`}
              >
                <Gamepad2 className="h-3.5 w-3.5 text-emerald-600" />
                {t.filterToys}
              </button>
              <button
                onClick={() => setCategory('other')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  category === 'other'
                    ? 'bg-stone-900 text-white'
                    : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
                }`}
              >
                <Package className="h-3.5 w-3.5 text-indigo-600" />
                {t.filterOther}
              </button>
              <button
                onClick={() => setOnlyNew(!onlyNew)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  onlyNew
                    ? 'bg-amber-600 text-white'
                    : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-50'
                }`}
              >
                {t.filterNewOnly}
              </button>
            </div>

            <div className="relative w-full lg:w-80">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-stone-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-xl border border-stone-300 bg-white pl-10 pr-4 py-2 text-sm focus:border-amber-600 focus:outline-none"
              />
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-96 animate-pulse rounded-2xl bg-stone-200/70" />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center text-stone-500">
              {lang === 'fr'
                ? 'Aucun produit trouvé.'
                : 'No products found.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product) => (
                <article
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-xs transition hover:shadow-lg"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-stone-100">
                    <img
                      src={product.image}
                      alt={lang === 'fr' ? product.nameFr : product.nameEn}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute left-3 top-3 flex gap-1.5">
                      {product.isNew && (
                        <span className="rounded-full bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white">
                          {lang === 'fr' ? 'Nouveau' : 'New'}
                        </span>
                      )}
                      <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-stone-800">
                        {product.subcategory}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <h3 className="text-base font-bold text-stone-900 leading-snug">
                        {lang === 'fr' ? product.nameFr : product.nameEn}
                      </h3>
                      <p className="mt-1.5 text-xs text-stone-600 line-clamp-2">
                        {lang === 'fr' ? product.descriptionFr : product.descriptionEn}
                      </p>
                      {product.specs && (
                        <p className="mt-2 text-[11px] font-medium text-stone-400">
                          {product.specs}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4">
                      <div>
                        <p className="text-lg font-bold text-amber-800">
                          {formatFCFA(product.price)}
                        </p>
                        <p className="text-[11px] text-stone-500">/ {product.unit}</p>
                      </div>

                      <button
                        disabled={!product.inStock}
                        onClick={() => addToCart(product)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-700 transition disabled:bg-stone-300 disabled:cursor-not-allowed"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {product.inStock ? t.addToCart : t.outOfStock}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Delivery & Logistics Pricing Section */}
        <section id="logistics" className="border-t border-stone-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="mb-8 max-w-2xl">
              <h2 className="text-3xl font-bold text-stone-900">{t.logisticsTitle}</h2>
              <p className="mt-1.5 text-sm text-stone-600">{t.logisticsSubtitle}</p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {deliveryZones
                .filter((z) => z.active)
                .map((zone) => (
                  <div
                    key={zone.id}
                    className={`flex flex-col justify-between rounded-2xl border p-5 ${
                      zone.type === 'pickup'
                        ? 'border-stone-200 bg-stone-50/70'
                        : 'border-amber-200/80 bg-[#FAF8F5]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-stone-900 text-amber-400">
                          {zone.type === 'pickup' ? (
                            <Store className="h-4 w-4" />
                          ) : (
                            <Truck className="h-4 w-4" />
                          )}
                        </span>
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-amber-800 border border-stone-200">
                          {zone.price === 0
                            ? lang === 'fr'
                              ? 'Gratuit (0 FCFA)'
                              : 'Free (0 FCFA)'
                            : formatFCFA(zone.price)}
                        </span>
                      </div>
                      <h3 className="mt-4 text-base font-bold text-stone-900">
                        {lang === 'fr' ? zone.nameFr : zone.nameEn}
                      </h3>
                      <p className="mt-1 text-xs text-stone-600">
                        {lang === 'fr' ? zone.areasFr : zone.areasEn}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center gap-1.5 border-t border-stone-200/70 pt-3 text-xs font-semibold text-stone-700">
                      <Clock className="h-3.5 w-3.5 text-amber-700" />
                      <span>{lang === 'fr' ? zone.etaFr : zone.etaEn}</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-stone-200 bg-stone-900 text-stone-300">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h3 className="text-lg font-bold text-white">{storeInfo.name}</h3>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-stone-400">
              <MapPin className="h-3.5 w-3.5 text-amber-400" /> {storeInfo.address}
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-xs">
            <a
              href={`tel:${storeInfo.phone.replace(/\s+/g, '')}`}
              className="flex items-center gap-1.5 hover:text-white transition"
            >
              <Phone className="h-3.5 w-3.5 text-amber-400" /> {storeInfo.phone}
            </a>
            <a
              href={`https://wa.me/${storeInfo.whatsapp.replace(/[^\d]/g, '')}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 transition"
            >
              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp: {storeInfo.whatsapp}
            </a>
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-amber-400" /> {storeInfo.hours}
            </span>
          </div>
        </div>
      </footer>

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        lang={lang}
        cart={cart}
        deliveryZones={deliveryZones}
        onUpdateQty={updateQty}
        onRemove={removeItem}
        onClearCart={() => setCart([])}
        storeAddress={storeInfo.address}
        storeWhatsapp={storeInfo.whatsapp}
        paymentAccounts={storeInfo.paymentAccounts}
      />

      <OrderTrackerModal
        isOpen={isTrackerOpen}
        onClose={() => setIsTrackerOpen(false)}
        lang={lang}
      />
    </div>
  );
}
