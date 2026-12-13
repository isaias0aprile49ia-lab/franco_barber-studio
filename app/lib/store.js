'use client';
import { supabase } from './supabase';

// ============================================================
// AUTH (Supabase)
// ============================================================

export const signUp = async (email, password, name) => {
  const { data, error } = await supabase().auth.signUp({
    email,
    password,
    options: { data: { name } },
  });
  return { user: data?.user ?? null, error };
};

export const signIn = async (email, password) => {
  const { data, error } = await supabase().auth.signInWithPassword({ email, password });
  return { user: data?.user ?? null, error };
};

export const signOut = async () => {
  await supabase().auth.signOut();
};

export const signInWithProvider = async (provider) => {
  const { error } = await supabase().auth.signInWithOAuth({
    provider,
    options: {
      // Torniamo alla home pulita (senza hash) così Supabase può
      // scambiare il code per la sessione senza interferenze.
      redirectTo: `${window.location.origin}/`,
      // Per Google: chiedi sempre di scegliere l'account ed evita
      // sessioni "appiccicate" che causano errori al re-login.
      queryParams: provider === 'google'
        ? { prompt: 'select_account', access_type: 'offline' }
        : undefined,
    },
  });
  return { error };
};

// Legge un eventuale errore OAuth restituito nell'URL al ritorno dal provider
// (es. ?error=access_denied&error_description=...). Restituisce il messaggio
// leggibile e ripulisce l'URL, oppure null se non c'è nessun errore.
export const consumeOAuthError = () => {
  if (typeof window === 'undefined') return null;
  const url = new URL(window.location.href);
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
  const err = url.searchParams.get('error') || hash.get('error');
  if (!err) return null;
  const desc =
    url.searchParams.get('error_description') ||
    hash.get('error_description') ||
    err;
  // Pulisci i parametri d'errore dall'URL così non riappaiono al refresh.
  ['error', 'error_description', 'error_code'].forEach((k) => url.searchParams.delete(k));
  url.hash = '';
  window.history.replaceState({}, '', url.pathname + url.search);
  return decodeURIComponent(desc.replace(/\+/g, ' '));
};

export const requestPasswordReset = async (email) => {
  const redirectTo = `${window.location.origin}/reset-password`;
  const { error } = await supabase().auth.resetPasswordForEmail(email, { redirectTo });
  return { error };
};

export const updatePassword = async (newPassword) => {
  const { error } = await supabase().auth.updateUser({ password: newPassword });
  return { error };
};

export const getCurrentUser = async () => {
  const { data: { session } } = await supabase().auth.getSession();
  return session?.user ?? null;
};

export const onAuthChange = (callback) => {
  const { data: { subscription } } = supabase().auth.onAuthStateChange((event, session) => {
    callback(session?.user ?? null, event);
  });
  return () => subscription.unsubscribe();
};

const userToAuthShape = (user) => {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.user_metadata?.name || user.email?.split('@')[0] || '',
  };
};
export { userToAuthShape };

// ============================================================
// BOOKINGS — sincronizzati con BarberFlow (multi-tenant)
// ============================================================

// La marca (Franco Barber) ha più sedi: sedi proprie e, in futuro, franchising.
// Il sito e l'app sono gli stessi per tutte: il cliente sceglie la sede e
// servizi, barbieri e prenotazioni si riferiscono solo a quella sede.
const MAIN_SHOP_SLUG = 'franco-barber-estudio';
const SHOP_KEY = 'franco.shop';
export const SHOP_EVENT = 'franco:shop-changed';

// Versione dell'informativa privacy promozionale (pagina /privacy).
// Va aumentata ogni volta che cambia il testo dell'informativa.
export const MARKETING_CONSENT_VERSION = 'mkt-2026-12-v1';

// Solo le colonne pubbliche: i visitatori non possono leggere le altre.
const SHOP_COLUMNS = 'id,slug,name,city,address,phone,hours,description,hero_image,logo_url,instagram';
const BARBER_COLUMNS = 'id,shop_id,name,role,image,color,specialties,display_order';
const SERVICE_COLUMNS = 'id,shop_id,name,description,price,price_label,duration_minutes,display_order';
const PRODUCT_COLUMNS = 'id,shop_id,name,description,price,image,category,display_order';

export const getSelectedShopSlug = () => {
  if (typeof window === 'undefined') return MAIN_SHOP_SLUG;
  try { return localStorage.getItem(SHOP_KEY) || MAIN_SHOP_SLUG; } catch { return MAIN_SHOP_SLUG; }
};

export const setSelectedShopSlug = (slug) => {
  if (typeof window === 'undefined' || !slug) return;
  try { localStorage.setItem(SHOP_KEY, slug); } catch { /* storage pieno o bloccato */ }
  window.dispatchEvent(new CustomEvent(SHOP_EVENT, { detail: { slug } }));
};

const _shops = new Map(); // slug → Promise<shop|null>

const fetchShop = async (slug) => {
  const { data, error } = await supabase()
    .from('shops')
    .select(SHOP_COLUMNS)
    .eq('slug', slug)
    .eq('active', true)
    .maybeSingle();
  if (error) { console.error('getShop', error); return null; }
  return data;
};

// Dati pubblici della sede (nome, indirizzo, orari, telefono…).
// Se la sede salvata non esiste più si torna alla sede principale.
export const getShop = async (slug = getSelectedShopSlug()) => {
  if (!_shops.has(slug)) _shops.set(slug, fetchShop(slug));
  const shop = await _shops.get(slug);
  if (!shop) {
    _shops.delete(slug);
    if (slug !== MAIN_SHOP_SLUG) return getShop(MAIN_SHOP_SLUG);
  }
  return shop;
};

export const getShopId = async (slug) => (await getShop(slug))?.id ?? null;

// Marca e sedi: nome, dati legali per la privacy e l'elenco delle sedi attive.
let _brand;
export const getPublicBrand = () => {
  if (!_brand) {
    _brand = (async () => {
      const mainId = await getShopId(MAIN_SHOP_SLUG);
      if (!mainId) return null;
      const { data, error } = await supabase().rpc('get_public_brand', { p_shop_id: mainId });
      if (error) { console.error('getPublicBrand', error); return null; }
      return data;
    })();
    _brand.then((b) => { if (!b) _brand = null; });
  }
  return _brand;
};

export const getLocations = async () => (await getPublicBrand())?.locations || [];

// Barbieri reali della sede (con il loro id e colore del SaaS)
export const getShopBarbers = async (slug) => {
  const shopId = await getShopId(slug);
  if (!shopId) return [];
  const { data, error } = await supabase()
    .from('barbers')
    .select(BARBER_COLUMNS)
    .eq('shop_id', shopId)
    .eq('active', true)
    .order('display_order', { ascending: true });
  if (error) { console.error('getShopBarbers', error); return []; }
  return data || [];
};

// Prodotti in vendita della sede, caricati dal gestionale Apriveit.
// Menu, home e footer li chiedono insieme: una sola richiesta ogni 30 s.
const _products = new Map(); // slug → { at, promise }
export const getShopProducts = (slug = getSelectedShopSlug()) => {
  const hit = _products.get(slug);
  if (hit && Date.now() - hit.at < 30000) return hit.promise;
  const promise = fetchShopProducts(slug);
  _products.set(slug, { at: Date.now(), promise });
  return promise;
};

const fetchShopProducts = async (slug) => {
  const shopId = await getShopId(slug);
  if (!shopId) return [];
  const { data, error } = await supabase()
    .from('products')
    .select(PRODUCT_COLUMNS)
    .eq('shop_id', shopId)
    .eq('active', true)
    .order('display_order', { ascending: true });
  if (error) { console.error('getShopProducts', error); return []; }
  return (data || []).map((p) => ({ ...p, price: Number(p.price) || 0, category: p.category || 'Altro' }));
};

// Listino servizi della sede (per i franchising viene dal listino della marca)
export const getShopServices = async (slug) => {
  const shopId = await getShopId(slug);
  if (!shopId) return [];
  const { data, error } = await supabase()
    .from('services')
    .select(SERVICE_COLUMNS)
    .eq('shop_id', shopId)
    .eq('active', true)
    .order('display_order', { ascending: true });
  if (error) { console.error('getShopServices', error); return []; }
  return data || [];
};

const MONTHS_IT = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
// Mappa dal formato DB BarberFlow al formato usato dal front-end Franco
const fromDb = (row) => {
  const d = new Date(row.date_iso);
  return {
    id: row.id,
    userEmail: row.client_email,
    clientName: row.client_name,
    clientPhone: row.client_phone,
    clientEmail: row.client_email,
    serviceId: row.service_id,
    serviceName: row.service_name,
    price: row.price != null ? `${Number(row.price).toFixed(2).replace('.', ',')}€` : '',
    date: `${d.getDate()} ${MONTHS_IT[d.getMonth()]}`,
    dateISO: row.date_iso,
    time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
    barber: row.barber_name || 'Qualsiasi disponibile',
    payment: row.payment_method || '',
    extras: row.extras || [],
    status: row.status,
    createdAt: new Date(row.created_at).getTime(),
  };
};

export const getMyBookings = async () => {
  const { data, error } = await supabase()
    .from('bookings')
    .select('*')
    .order('date_iso', { ascending: false });
  if (error) { console.error('getMyBookings', error); return []; }
  return (data || []).map(fromDb);
};

export const getBookingsForDate = async (date) => {
  const start = new Date(date); start.setHours(0, 0, 0, 0);
  const end = new Date(date); end.setHours(23, 59, 59, 999);
  const { data, error } = await supabase()
    .from('bookings')
    .select('*')
    .gte('date_iso', start.toISOString())
    .lte('date_iso', end.toISOString())
    .order('date_iso', { ascending: true });
  if (error) { console.error('getBookingsForDate', error); return []; }
  return (data || []).map(fromDb);
};

// Franjas OCUPADAS de la sede en un día, para calcular la disponibilidad en
// el sitio público. Usa el RPC `get_busy_slots` (SECURITY DEFINER) porque el
// RLS de `bookings` impide a un visitante anónimo leer las reservas de otros.
// Devuelve rangos normalizados a minutos-desde-medianoche (hora local), SIN
// datos personales.
export const getBusySlots = async (date, slug) => {
  const shopId = await getShopId(slug);
  if (!shopId) return [];
  const start = new Date(date); start.setHours(0, 0, 0, 0);
  const end = new Date(start); end.setDate(end.getDate() + 1);
  const { data, error } = await supabase().rpc('get_busy_slots', {
    p_shop_id: shopId,
    p_start: start.toISOString(),
    p_end: end.toISOString(),
  });
  if (error) { console.error('getBusySlots', error); return []; }
  return (data || []).map((r) => {
    const d = new Date(r.date_iso);
    const startMin = d.getHours() * 60 + d.getMinutes();
    return {
      startMin,
      endMin: startMin + (r.duration_minutes || 30),
      barberId: r.barber_id,
      isBlock: !!r.is_block,
    };
  });
};

// Il SaaS accetta solo questi metodi di pagamento.
const PAYMENT_VALUES = { 'In Salone': null, Carta: 'card', ApplePay: 'card' };

// Messaggi per gli errori restituiti dalle funzioni del SaaS.
const RPC_ERRORS = {
  invalid_client_name: 'Inserisci il tuo nome e cognome.',
  missing_contact: 'Inserisci email o telefono.',
  invalid_client_email: 'Email non valida.',
  invalid_client_phone: 'Numero di telefono non valido.',
  invalid_email: 'Email non valida.',
  invalid_date: "L'orario scelto non è più disponibile.",
  shop_not_found: 'Sede non disponibile.',
  service_not_found: 'Servizio non disponibile in questa sede.',
  barber_not_found: 'Barbiere non disponibile in questa sede.',
  rate_limited: 'Troppe richieste in poco tempo. Riprova più tardi.',
  too_many_open: 'Hai già 5 prenotazioni attive in questa sede.',
  consent_contact_missing: 'Per ricevere le promozioni inserisci il contatto del canale scelto.',
  consent_policy_missing: 'Consenso non valido. Ricarica la pagina e riprova.',
  consent_not_available: 'Al momento non raccogliamo iscrizioni alle promozioni.',
};
const friendlyError = (error) => {
  if (!error) return null;
  return { message: error.hint || RPC_ERRORS[error.message] || 'Qualcosa è andato storto. Riprova.' };
};

// Prenotazione tramite la funzione sicura del SaaS: controlla sede, servizio,
// barbiere e data, prende prezzo e durata dal listino e registra i consensi
// promozionali (solo se il cliente spunta le caselle). Se l'utente è loggato
// la prenotazione resta collegata al suo account.
export const createBooking = async (booking) => {
  const shopId = await getShopId(booking.shopSlug);
  if (!shopId) return { error: { message: 'Sede non trovata. Riprova più tardi.' } };
  if (!booking.serviceId) return { error: { message: 'Scegli un servizio.' } };

  // Combina data (Date) + ora ("HH:MM") in un datetime ISO
  const when = new Date(booking.when);
  if (booking.time) {
    const [h, m] = String(booking.time).split(':').map(Number);
    when.setHours(h || 0, m || 0, 0, 0);
  }

  const wantsPromo = !!booking.marketingEmail || !!booking.marketingWhatsapp;
  const { error } = await supabase().rpc('create_public_booking', {
    p_shop_id: shopId,
    p_service_id: booking.serviceId,
    p_date_iso: when.toISOString(),
    p_client_name: booking.clientName,
    p_client_phone: booking.clientPhone,
    p_client_email: booking.clientEmail,
    p_barber_id: booking.barberId || null,
    p_payment_method: PAYMENT_VALUES[booking.payment] ?? null,
    p_marketing_email: !!booking.marketingEmail,
    p_marketing_whatsapp: !!booking.marketingWhatsapp,
    p_policy_version: wantsPromo ? MARKETING_CONSENT_VERSION : null,
  });
  if (error) console.error('createBooking', error);
  return { data: null, error: friendlyError(error) };
};

export const updateBooking = async (id, patch) => {
  const dbPatch = {};
  if (patch.status !== undefined) dbPatch.status = patch.status;
  if (patch.extras !== undefined) dbPatch.extras = patch.extras;
  if (patch.dateISO !== undefined) dbPatch.date_iso = patch.dateISO;
  if (patch.barber !== undefined) dbPatch.barber_name = patch.barber;
  const { error } = await supabase().from('bookings').update(dbPatch).eq('id', id);
  return { error };
};

// ============================================================
// ORDERS (Supabase)
// ============================================================

export const getMyOrders = async () => {
  const { data } = await supabase()
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });
  return data || [];
};

export const createOrder = async (order) => {
  const user = await getCurrentUser();
  const shopId = await getShopId();
  // Senza rileggere la riga: chi ordina senza account non può leggere gli ordini.
  const { error } = await supabase().from('orders').insert({
    shop_id: shopId,
    user_id: user?.id ?? null,
    user_email: user?.email ?? null,
    reference: order.reference,
    items: order.items,
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
  });
  return { data: error ? null : { reference: order.reference }, error };
};

// ============================================================
// NEWSLETTER (Supabase)
// ============================================================

// Iscrizione con consenso esplicito: diventa un cliente della marca con
// consenso email registrato (informativa /privacy, versione inclusa).
export const subscribeNewsletter = async (email) => {
  const clean = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    return { error: { message: 'Email non valida' } };
  }
  const shopId = await getShopId();
  if (!shopId) return { error: { message: 'Servizio non disponibile. Riprova più tardi.' } };
  const { error } = await supabase().rpc('subscribe_brand_newsletter', {
    p_shop_id: shopId,
    p_email: clean,
    p_policy_version: MARKETING_CONSENT_VERSION,
  });
  if (error) console.error('subscribeNewsletter', error);
  return { error: friendlyError(error) };
};

// ============================================================
// CART (localStorage — session-only, non serve nel database)
// ============================================================

const CART_KEY = 'franco.cart';
export const CART_EVENT = 'franco:cart-changed';

const readCart = () => {
  if (typeof window === 'undefined') return [];
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; }
};
const writeCart = (items) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(CART_EVENT));
};

export const getCart = () => readCart();

export const addToCart = (productId, qty = 1) => {
  const cart = readCart();
  const existing = cart.find((i) => i.id === productId);
  if (existing) existing.qty += qty;
  else cart.push({ id: productId, qty });
  writeCart(cart);
};

export const setCartQty = (productId, qty) => {
  const cart = readCart();
  const item = cart.find((i) => i.id === productId);
  if (!item) return;
  if (qty <= 0) writeCart(cart.filter((i) => i.id !== productId));
  else { item.qty = qty; writeCart(cart); }
};

export const removeFromCart = (productId) => writeCart(readCart().filter((i) => i.id !== productId));
export const clearCart = () => writeCart([]);
