// Formattazione dei dati della sede (dal gestionale Apriveit).

const DAYS = [
  { id: 'mon', label: 'Lunedì', short: 'Lun' },
  { id: 'tue', label: 'Martedì', short: 'Mar' },
  { id: 'wed', label: 'Mercoledì', short: 'Mer' },
  { id: 'thu', label: 'Giovedì', short: 'Gio' },
  { id: 'fri', label: 'Venerdì', short: 'Ven' },
  { id: 'sat', label: 'Sabato', short: 'Sab' },
  { id: 'sun', label: 'Domenica', short: 'Dom' },
];

// Orari raggruppati per giorni consecutivi uguali:
// [{ day: 'Lunedì – Venerdì', short: 'Lun – Ven', time: '09:00 – 19:00' }, …]
// Vuoto se la sede non ha ancora impostato gli orari.
export function formatHours(hours) {
  if (!Array.isArray(hours) || hours.length === 0) return [];
  const byDay = new Map(hours.map((h) => [h.day, h]));
  const rows = DAYS.map((d) => {
    const h = byDay.get(d.id);
    const time = !h || h.closed || !h.open || !h.close ? 'Chiuso' : `${h.open} – ${h.close}`;
    return { ...d, time };
  });
  const groups = [];
  for (const r of rows) {
    const last = groups[groups.length - 1];
    if (last && last.time === r.time) last.to = r;
    else groups.push({ from: r, to: r, time: r.time });
  }
  return groups.map((g) => ({
    day: g.from === g.to ? g.from.label : `${g.from.label} – ${g.to.label}`,
    short: g.from === g.to ? g.from.short : `${g.from.short} – ${g.to.short}`,
    time: g.time,
  }));
}

const titleCase = (s) => String(s || '').replace(/(^|[\s'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());

export const shopCity = (shop) => titleCase(shop?.city || '');

export const shopAddress = (shop) =>
  [shop?.address, shopCity(shop)].filter(Boolean).join(', ');

export const telHref = (phone) => `tel:${String(phone || '').replace(/[^\d+]/g, '')}`;

// Link WhatsApp dal telefono della sede (numeri italiani senza prefisso → +39)
export const whatsappHref = (phone) => {
  let n = String(phone || '').replace(/[^\d+]/g, '');
  if (!n) return null;
  if (n.startsWith('+')) n = n.slice(1);
  else if (n.startsWith('00')) n = n.slice(2);
  else n = `39${n}`;
  return `https://wa.me/${n}`;
};

export const instagramHref = (ig) => {
  const v = String(ig || '').trim();
  if (!v) return null;
  if (/^https?:\/\//.test(v)) return v;
  return `https://instagram.com/${v.replace(/^@/, '')}`;
};

export const instagramHandle = (ig) => {
  const v = String(ig || '').trim().replace(/\/$/, '');
  if (!v) return '';
  return '@' + v.split('/').pop().replace(/^@/, '');
};
