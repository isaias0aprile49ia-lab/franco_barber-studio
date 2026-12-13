'use client';
import { useEffect, useState } from 'react';
import { getShopServices, SHOP_EVENT } from '../lib/store';
import { toServiceCards } from '../lib/serviceCard';
import ServiceCard from './ServiceCard';

// Listino della sede scelta dal gestionale (pagina /servizi)
export default function ServicesGrid({ className }) {
  const [services, setServices] = useState([]);
  useEffect(() => {
    const load = () => getShopServices().then((rows) => setServices(toServiceCards(rows)));
    load();
    window.addEventListener(SHOP_EVENT, load);
    return () => window.removeEventListener(SHOP_EVENT, load);
  }, []);
  return (
    <div className={className}>
      {services.map((s, i) => (
        <ServiceCard key={s.id} service={s} delay={(i % 4) * 70} />
      ))}
    </div>
  );
}
