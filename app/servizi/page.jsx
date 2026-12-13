import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import Reveal from '../components/Reveal';
import ServicesGrid from '../components/ServicesGrid';
import styles from './servizi.module.css';

export const metadata = {
  title: 'Servizi',
  description: 'Tutti i servizi di Franco Barber Studio: tagli, barba, rasatura e trattamenti. Prenota online.',
};

export default function ServiziPage() {
  return (
    <section className={styles.page} aria-labelledby="servizi-title">
      <div className="container">
        <Reveal>
          <Link href="/" className={styles.back}>
            <ArrowLeft size={16} aria-hidden="true" /> Torna alla home
          </Link>
          <p className="section-label">I nostri servizi</p>
          <h1 id="servizi-title" className="section-title">Tutti i nostri servizi</h1>
          <div className="divider" />
          <p className={styles.intro}>
            Scegli il servizio che preferisci e prenota in pochi secondi:
            tocca una scheda per prenotarla.
          </p>
        </Reveal>

        <ServicesGrid className={styles.grid} />
      </div>
    </section>
  );
}
