import { services as STATIC_SERVICES } from './data';

// Foto dei servizi presenti nel sito (in attesa delle foto nel gestionale)
const PHOTO_BY_NAME = new Map(
  STATIC_SERVICES.filter((s) => s.image).map((s) => [s.name.trim().toLowerCase(), s.image])
);

// Servizio del gestionale → formato delle card del sito
export const mapService = (s) => ({
  id: s.id,
  name: s.name,
  description: s.description,
  price: s.price_label || (s.price != null ? `${Number(s.price)}€` : ''),
  duration: `${s.duration_minutes} min`,
  image: s.image || PHOTO_BY_NAME.get(String(s.name || '').trim().toLowerCase()) || null,
});

// Le foto si mostrano solo se ce l'hanno tutti i servizi: card tutte uguali.
export const toServiceCards = (rows) => {
  const cards = rows.map(mapService);
  return cards.every((c) => c.image) ? cards : cards.map((c) => ({ ...c, image: null }));
};
