'use client';
import Link from 'next/link';
import { MapPin, Phone, Clock, Instagram, MessageCircle, CalendarCheck } from 'lucide-react';
import { useShop } from '../lib/useShopData';
import { formatHours, shopAddress, telHref, whatsappHref, instagramHref, instagramHandle } from '../lib/shopInfo';
import Reveal from '../components/Reveal';
import styles from './contatti.module.css';

// Contatti della sede scelta, dal gestionale: solo i dati compilati.
export default function ContactDetails() {
  const shop = useShop();
  if (!shop) return null;

  const address = shopAddress(shop);
  const phone = shop.phone || '';
  const wa = whatsappHref(phone);
  const ig = instagramHref(shop.instagram);
  const hours = formatHours(shop.hours);
  const query = encodeURIComponent(`${shop.name} ${address}`);

  const cards = [
    shop.address && { key: 'addr', href: `https://www.google.com/maps/search/?api=1&query=${query}`, external: true, icon: <MapPin size={22} />, label: 'Indirizzo', value: address },
    phone && { key: 'tel', href: telHref(phone), icon: <Phone size={22} />, label: 'Telefono', value: phone },
    wa && { key: 'wa', href: wa, external: true, icon: <MessageCircle size={22} />, label: 'WhatsApp', value: 'Scrivici' },
    ig && { key: 'ig', href: ig, external: true, icon: <Instagram size={22} />, label: 'Instagram', value: instagramHandle(shop.instagram) },
    { key: 'book', href: '/#reservar', icon: <CalendarCheck size={22} />, label: 'Prenota online', value: 'Scegli servizio e orario' },
  ].filter(Boolean);

  return (
    <>
      {!shop.address && !phone && hours.length === 0 && (
        <p className={styles.notice}>
          Stiamo aggiornando indirizzo e orari della sede. Nel frattempo puoi <Link href="/#reservar">prenotare online</Link>.
        </p>
      )}
      <div className={styles.grid}>
        {cards.map((c, i) => (
          <Reveal key={c.key} as="a" href={c.href} className={styles.card} delay={i * 70}
                  {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
            <span className={styles.icon}>{c.icon}</span>
            <span className={styles.label}>{c.label}</span>
            <span className={styles.value}>{c.value}</span>
          </Reveal>
        ))}
      </div>

      {hours.length > 0 && (
        <Reveal className={styles.hours}>
          <div className={styles.hoursHead}>
            <Clock size={18} aria-hidden="true" />
            <h2 className={styles.hoursTitle}>Orari di apertura</h2>
          </div>
          <ul className={styles.hoursList}>
            {hours.map(({ day, time }) => (
              <li key={day} className={styles.hourRow}>
                <span>{day}</span>
                <span className={styles.hourTime}>{time}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      )}

      {shop.address && (
        <Reveal className={styles.mapWrap}>
          <iframe
            title={`Mappa ${shop.name}`}
            src={`https://www.google.com/maps?q=${query}&output=embed`}
            className={styles.map}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </Reveal>
      )}

    </>
  );
}
