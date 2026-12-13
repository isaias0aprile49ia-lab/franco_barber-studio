'use client';
import Link from 'next/link';
import { useShopProducts } from '../lib/useShopData';
import ProductCard from './ProductCard';

// Tutti i prodotti della sede (pagina /prodotti)
export default function ProductsGrid({ className, emptyClassName }) {
  const products = useShopProducts();
  if (products === null) return null;
  if (products.length === 0) {
    return (
      <div className={emptyClassName}>
        <p>Al momento non vendiamo prodotti online. Chiedi in salone: ti consigliamo noi quelli giusti per te.</p>
        <Link href="/#reservar" className="btn btn-gold">Prenota un appuntamento</Link>
      </div>
    );
  }
  return (
    <div className={className}>
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} delay={(i % 4) * 60} />
      ))}
    </div>
  );
}
