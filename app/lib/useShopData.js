'use client';
import { useEffect, useState } from 'react';
import { getShop, getShopProducts, getCart, removeFromCart, SHOP_EVENT } from './store';

// Dati pubblici della sede scelta dal cliente (nome, indirizzo, telefono,
// orari…): si aggiornano quando il cliente cambia sede.
export function useShop() {
  const [shop, setShop] = useState(null);
  useEffect(() => {
    let alive = true;
    const load = () => getShop().then((s) => { if (alive) setShop(s || null); });
    load();
    window.addEventListener(SHOP_EVENT, load);
    return () => { alive = false; window.removeEventListener(SHOP_EVENT, load); };
  }, []);
  return shop;
}

// Prodotti della sede dal gestionale. `null` finché si caricano.
// Gli articoli del carrello che la sede non vende più vengono tolti.
export function useShopProducts() {
  const [products, setProducts] = useState(null);
  useEffect(() => {
    let alive = true;
    const load = () => getShopProducts().then((rows) => {
      if (!alive) return;
      setProducts(rows);
      const ids = new Set(rows.map((p) => p.id));
      getCart().filter((i) => !ids.has(i.id)).forEach((i) => removeFromCart(i.id));
    });
    load();
    window.addEventListener(SHOP_EVENT, load);
    const onVisible = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      window.removeEventListener(SHOP_EVENT, load);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
  return products;
}
