import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import ContactDetails from './ContactDetails';
import Reveal from '../components/Reveal';
import styles from './contatti.module.css';

export const metadata = {
  title: 'Contatti',
  description: 'Dove siamo, orari e come contattare Franco Barber Studio.',
};


export default function ContattiPage() {
  return (
    <section className={styles.page} aria-labelledby="contatti-title">
      <div className="container">
        <Reveal>
          <Link href="/" className={styles.back}>
            <ArrowLeft size={16} aria-hidden="true" /> Torna alla home
          </Link>
          <p className="section-label">Contatti</p>
          <h1 id="contatti-title" className="section-title">Mettiti in contatto</h1>
          <div className="divider" />
          <p className={styles.intro}>
            Passa a trovarci o scrivici: siamo a tua disposizione per qualsiasi informazione.
          </p>
        </Reveal>

        <ContactDetails />
      </div>
    </section>
  );
}
