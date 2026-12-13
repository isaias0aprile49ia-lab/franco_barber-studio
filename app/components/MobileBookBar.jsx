'use client';
import { useEffect, useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import styles from './MobileBookBar.module.css';

// Sul telefono, un pulsante «Prenota» sempre a portata di pollice
// dopo la copertina; sparisce vicino al fondo pagina (dove c'è il footer).
export default function MobileBookBar() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const nearBottom = window.innerHeight + y > document.documentElement.scrollHeight - 260;
      setShow(y > 420 && !nearBottom);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div className={`${styles.bar} ${show ? styles.visible : ''}`} aria-hidden={!show}>
      <a href="#reservar" className={`btn btn-gold ${styles.cta}`} tabIndex={show ? 0 : -1}>
        <CalendarCheck size={18} aria-hidden="true" /> Prenota ora
      </a>
    </div>
  );
}
