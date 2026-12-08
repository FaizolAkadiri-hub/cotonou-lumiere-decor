import React, { useEffect, useState } from 'react';
import { ExternalLink, Globe, Lock, LogOut, Store } from 'lucide-react';
import { DeliveryZone, Language, Product } from './types';
import { OwnerDashboard } from './components/OwnerDashboard';

const TOKEN_KEY = 'eclat_admin_token';

export default function AdminApp() {
  const [lang, setLang] = useState<Language>('fr');
  const [token, setToken] = useState<string>(() => localStorage.getItem(TOKEN_KEY) || '');
  const [checkingAuth, setCheckingAuth] = useState<boolean>(Boolean(localStorage.getItem(TOKEN_KEY)));
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>([]);

  const loadProducts = async () => {
    try {
      const res = await fetch('/api/products');
      const data = await res.json();
      setProducts(data);
    } catch {
      // ignore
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

  const handleUnauthorized = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
  };

  useEffect(() => {
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    fetch('/api/admin/me', {
      headers: { 'x-admin-token': token },
    })
      .then((res) => {
        if (!res.ok) throw new Error('Unauthorized');
        loadProducts();
        loadLogistics();
      })
      .catch(() => {
        handleUnauthorized();
      })
      .finally(() => setCheckingAuth(false));
  }, [token]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Mot de passe incorrect');
      }
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setPassword('');
    } catch (err: unknown) {
      setLoginError(err instanceof Error ? err.message : 'Erreur de connexion');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { 'x-admin-token': token },
      }).catch(() => {});
    }
    handleUnauthorized();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#1E1B18]">
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-900 text-amber-400">
              <Store className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-stone-900 leading-none">
                {lang === 'fr' ? 'Administration Boutique' : 'Store Admin'}
              </h1>
              <p className="mt-0.5 text-xs text-stone-500">Éclat & Bâtiment Cotonou</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              <Globe className="h-3.5 w-3.5" />
              {lang === 'fr' ? 'EN' : 'FR'}
            </button>
            <a
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              <span>{lang === 'fr' ? 'Voir la boutique' : 'View Store'}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            {token && (
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {lang === 'fr' ? 'Déconnexion' : 'Logout'}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {checkingAuth ? (
          <div className="flex h-64 items-center justify-center text-sm text-stone-500">
            {lang === 'fr' ? 'Vérification...' : 'Checking session...'}
          </div>
        ) : !token ? (
          <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-16">
            <form
              onSubmit={handleLogin}
              className="rounded-2xl border border-stone-200 bg-white p-7 shadow-sm space-y-5"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-stone-900">
                    {lang === 'fr' ? 'Accès Administration' : 'Admin Sign In'}
                  </h2>
                  <p className="text-xs text-stone-500">
                    {lang === 'fr'
                      ? 'Entrez le mot de passe pour gérer la boutique.'
                      : 'Enter the admin password to manage the store.'}
                  </p>
                </div>
              </div>

              {loginError && (
                <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {loginError}
                </p>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                  {lang === 'fr' ? 'Mot de passe' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full rounded-xl bg-stone-900 py-3 text-sm font-semibold text-white hover:bg-amber-800 transition disabled:opacity-50"
              >
                {loggingIn
                  ? '...'
                  : lang === 'fr'
                  ? 'Se connecter'
                  : 'Sign In'}
              </button>
            </form>
          </div>
        ) : (
          <OwnerDashboard
            lang={lang}
            adminToken={token}
            onUnauthorized={handleUnauthorized}
            products={products}
            deliveryZones={deliveryZones}
            onRefreshProducts={loadProducts}
            onRefreshLogistics={loadLogistics}
          />
        )}
      </main>
    </div>
  );
}
