'use client';
import Image from 'next/image';
import { Instagram, MessageCircle, Phone, MapPin, CalendarCheck } from 'lucide-react';
import { useShop, useShopProducts } from '../lib/useShopData';
import { formatHours, shopAddress, telHref, whatsappHref, instagramHref } from '../lib/shopInfo';
import styles from './Footer.module.css';

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/servizi', label: 'Servizi' },
  { href: '/#equipo', label: 'Barbieri' },
  { href: '/prodotti', label: 'Prodotti' },
  { href: '/#galleria', label: 'Galleria' },
  { href: '/contatti', label: 'Contatti' },
];

const INFO = [
  { label: 'Chi siamo', href: '/#equipo' },
  { label: 'Informativa sulla privacy', href: '/privacy' },
];

// Contatti, orari e social della sede scelta, dal gestionale Apriveit:
// si mostra solo quello che la sede ha compilato.
export default function Footer() {
  const year = new Date().getFullYear();
  const shop = useShop();
  const products = useShopProducts();
  const links = LINKS.filter((l) => l.href !== '/prodotti' || (products?.length || 0) > 0);

  const address = shopAddress(shop);
  const phone = shop?.phone || '';
  const wa = whatsappHref(phone);
  const ig = instagramHref(shop?.instagram);
  const hours = formatHours(shop?.hours);
  const mapsHref = address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${shop?.name || ''} ${address}`)}` : null;

  return (
    <footer id="contacto" className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.brand}>
          <Image
            src="/logo-white.png"
            alt="Franco Barber Studio"
            width={600}
            height={400}
            className={styles.logo}
          />
          <p className={styles.tagline}>
            Il tuo stile, la nostra passione.<br />
            Qualità, precisione e fiducia in ogni taglio.
          </p>
          {(ig || wa) && (
            <div className={styles.social}>
              {ig && (
                <a href={ig} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className={styles.socialLink}>
                  <Instagram size={18} />
                </a>
              )}
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className={styles.socialLink}>
                  <MessageCircle size={18} />
                </a>
              )}
            </div>
          )}
        </div>

        <div className={styles.col}>
          <h4 className={styles.colTitle}>Collegamenti</h4>
          <ul className={styles.list}>
            {links.map((l) => (
              <li key={l.href}><a href={l.href} className={styles.colLink}>{l.label}</a></li>
            ))}
          </ul>
        </div>

        <div className={styles.col}>
          <h4 className={styles.colTitle}>Informazioni</h4>
          <ul className={styles.list}>
            {INFO.map((t) => (
              <li key={t.label}><a href={t.href} className={styles.colLink}>{t.label}</a></li>
            ))}
          </ul>
        </div>

        <div className={styles.col}>
          <h4 className={styles.colTitle}>Contatti</h4>
          <ul className={styles.contactList}>
            {address && (
              <li>
                <a href={mapsHref} target="_blank" rel="noopener noreferrer" className={styles.contactRow}>
                  <MapPin size={15} aria-hidden="true" /> {address}
                </a>
              </li>
            )}
            {phone && (
              <li>
                <a href={telHref(phone)} className={styles.contactRow}>
                  <Phone size={15} aria-hidden="true" /> {phone}
                </a>
              </li>
            )}
            {hours.map(({ short, time }) => (
              <li key={short} className={styles.contactRow}>
                <span>{short}: {time}</span>
              </li>
            ))}
            <li>
              <a href="#reservar" className={styles.contactRow}>
                <CalendarCheck size={15} aria-hidden="true" /> Prenota online
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className={`container ${styles.bottom}`}>
        <p>© {year} Franco Barber Studio. Tutti i diritti riservati.</p>
      </div>
    </footer>
  );
}
