'use client';
import Image from 'next/image';
import { Apple, Play, CalendarCheck, Scissors } from 'lucide-react';
import { useShop } from '../lib/useShopData';
import styles from './Hero.module.css';

// Link agli store solo quando l'app è pubblicata (variabili su Vercel).
const APP_STORE_URL = process.env.NEXT_PUBLIC_APP_STORE_URL || '';
const PLAY_STORE_URL = process.env.NEXT_PUBLIC_PLAY_STORE_URL || '';

// Foto di copertina: quella della sede nel gestionale, altrimenti il salone.
const DEFAULT_PHOTO = '/gallery/lavoro-6.jpg';

export default function Hero() {
  const shop = useShop();
  const photo = shop?.hero_image || DEFAULT_PHOTO;
  const remote = /^https?:\/\//.test(photo);

  return (
    <section id="top" className={styles.hero} aria-label="Copertina">
      <div className={`container ${styles.inner}`}>
        <div className={styles.copy}>
          <p className="section-label">Il tuo stile, la nostra passione</p>
          <h1 className={styles.title}>
            Prenota il tuo<br />
            appuntamento <em>in modo</em><br />
            facile e veloce
          </h1>
          <p className={styles.subtitle}>
            Scegli il tuo taglio, il barbiere e l&apos;orario preferito.
            Prenota online in pochi secondi.
          </p>

          <div className={styles.actions}>
            <a href="#reservar" className={`btn btn-gold ${styles.mainCta}`}>
              <CalendarCheck size={18} aria-hidden="true" /> Prenota ora
            </a>
            <a href="/#servicios" className={`btn btn-outline ${styles.mainCta}`}>
              <Scissors size={17} aria-hidden="true" /> Vedi i servizi
            </a>
          </div>

          {(APP_STORE_URL || PLAY_STORE_URL) && (
            <div className={styles.stores}>
              {APP_STORE_URL && (
                <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" className={styles.storeBadge}>
                  <Apple size={26} aria-hidden="true" />
                  <span><small>Scarica su</small>App Store</span>
                </a>
              )}
              {PLAY_STORE_URL && (
                <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" className={styles.storeBadge}>
                  <Play size={24} aria-hidden="true" />
                  <span><small>Disponibile su</small>Google Play</span>
                </a>
              )}
            </div>
          )}
        </div>

        <div className={styles.media}>
          <div className={styles.photo}>
            <Image
              src={photo}
              alt={shop?.name ? `Il salone ${shop.name}` : 'Il salone Franco Barber Studio'}
              fill
              priority
              sizes="(max-width: 920px) 100vw, 50vw"
              className={styles.photoImg}
              unoptimized={remote && !photo.includes('.supabase.co/storage/v1/object/public/')}
            />
          </div>
          <div className={styles.badge} aria-hidden="true">
            <span className={styles.badgeNum}>+10</span>
            <span className={styles.badgeText}>anni di<br />esperienza</span>
          </div>
        </div>
      </div>
    </section>
  );
}
