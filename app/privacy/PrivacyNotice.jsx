'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getPublicBrand, MARKETING_CONSENT_VERSION } from '../lib/store';
import styles from './privacy.module.css';

// Informativa per i consensi promozionali raccolti nella prenotazione e nella
// newsletter. È la stessa pubblicata dal SaaS (Apriveit), con i dati legali
// che la marca inserisce nel pannello. Il testo va verificato dal consulente
// privacy della marca; se cambia, aumentare MARKETING_CONSENT_VERSION.
export default function PrivacyNotice() {
  const [state, setState] = useState({ loading: true, brand: null });

  useEffect(() => {
    getPublicBrand().then((brand) => setState({ loading: false, brand }));
  }, []);

  const { loading, brand } = state;

  return (
    <section className={styles.page} aria-labelledby="privacy-title">
      <div className={`container ${styles.inner}`}>
        <Link href="/" className={styles.back}>
          <ArrowLeft size={16} aria-hidden="true" /> Torna alla home
        </Link>

        {loading && <p>Caricamento…</p>}

        {!loading && !brand?.marketing_ready && (
          <>
            <h1 id="privacy-title" className={styles.title}>Informativa non disponibile</h1>
            <p>Al momento non raccogliamo consensi per comunicazioni promozionali.</p>
          </>
        )}

        {!loading && brand?.marketing_ready && (
          <>
            <p className="section-label">{brand.name}</p>
            <h1 id="privacy-title" className={styles.title}>
              Informativa sul trattamento dei dati personali per finalità promozionali
            </h1>
            <p className={styles.lead}>
              Ai sensi dell&apos;art. 13 del Regolamento (UE) 2016/679 (GDPR). Riguarda solo le comunicazioni
              promozionali di {brand.name}. Per i dati usati per gestire la prenotazione rivolgiti al salone.
            </p>

            <h2>1. Titolare del trattamento</h2>
            <p>
              {[brand.legal_name, brand.legal_address, brand.vat_number ? `P.IVA ${brand.vat_number}` : null]
                .filter(Boolean).join(', ')}
              . Per qualsiasi richiesta sulla privacy:{' '}
              <a href={`mailto:${brand.privacy_email}`}>{brand.privacy_email}</a>.
            </p>

            <h2>2. Quali dati trattiamo</h2>
            <p>
              I dati che ci fornisci (nome, numero di telefono, indirizzo email) e la sede {brand.name} in cui
              hai prenotato o da cui ti sei iscritto.
            </p>

            <h2>3. Finalità e base giuridica</h2>
            <p>
              Inviarti offerte, promozioni e novità di {brand.name} su WhatsApp e/o via email, solo sui canali
              che hai scelto. La base giuridica è il tuo consenso (art. 6, par. 1, lett. a GDPR e art. 130 del
              D.lgs. 196/2003). Il consenso è facoltativo: se non lo dai puoi prenotare comunque.
            </p>

            <h2>4. Chi tratta i dati</h2>
            <p>
              I dati sono gestiti tramite la piattaforma Apriveit e dai fornitori tecnici usati per inviare email
              e messaggi WhatsApp, che agiscono come responsabili del trattamento per conto del titolare. I tuoi
              dati non vengono venduti.
            </p>

            <h2>5. Per quanto tempo</h2>
            <p>
              Finché il consenso resta attivo. Dopo la revoca non riceverai più comunicazioni promozionali;
              conserviamo solo la registrazione del consenso e della revoca, per dimostrare di aver rispettato
              la tua scelta.
            </p>

            <h2>6. I tuoi diritti</h2>
            <p>
              Puoi chiedere l&apos;accesso, la rettifica, la cancellazione, la limitazione, l&apos;opposizione e la
              portabilità dei tuoi dati (artt. 15–22 GDPR), e revocare il consenso in qualsiasi momento senza
              pregiudicare quanto fatto prima della revoca. Puoi anche proporre reclamo al Garante per la
              protezione dei dati personali (
              <a href="https://www.garanteprivacy.it" target="_blank" rel="noopener noreferrer">garanteprivacy.it</a>).
            </p>

            <h2>7. Come revocare il consenso</h2>
            <p>
              Scrivi a <a href={`mailto:${brand.privacy_email}`}>{brand.privacy_email}</a> oppure chiedilo in una
              delle sedi {brand.name}.
            </p>

            <p className={styles.version}>Versione {MARKETING_CONSENT_VERSION}</p>
          </>
        )}
      </div>
    </section>
  );
}
