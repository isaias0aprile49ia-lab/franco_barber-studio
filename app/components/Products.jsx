'use client';
import Link from 'next/link';
import { useShopProducts } from '../lib/useShopData';
import Reveal from './Reveal';
import ProductCard from './ProductCard';
import styles from './Products.module.css';

// Prodotti in evidenza della sede, dal gestionale. Se la sede non vende
// prodotti online la sezione non compare.
export default function Products() {
  const products = useShopProducts();
  if (!products || products.length === 0) return null;

  return (
    <section id="prodotti" className={`section section-alt ${styles.products}`} aria-labelledby="products-title">
      <div className="container">
        <Reveal>
          <p className="section-label">Prodotti in evidenza</p>
          <h2 id="products-title" className="section-title">I preferiti dei nostri clienti</h2>
          <div className="divider" />
        </Reveal>

        <div className={styles.grid}>
          {products.slice(0, 5).map((p, i) => (
            <ProductCard key={p.id} product={p} delay={i * 60} />
          ))}
        </div>

        {products.length > 5 && (
          <Reveal className={styles.cta}>
            <Link href="/prodotti" className="btn btn-outline">Vedi tutti i prodotti</Link>
          </Reveal>
        )}
      </div>
    </section>
  );
}
