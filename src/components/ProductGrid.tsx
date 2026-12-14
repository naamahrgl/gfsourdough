import { products } from '../lib/products';
import ProductCard from './ProductCard';
import type { Lang } from '../i18n/config';
import { productGrid } from '../styles/styles';

export default function ProductGrid({ lang, onlyCourses = false }: { lang: Lang; onlyCourses?: boolean }) {
  const list = onlyCourses ? products.filter((p) => p.isCourse) : products;
  return (
    <div className={productGrid}>
      {list.map((p) => (
        <ProductCard key={p.id} product={p} lang={lang} />
      ))}
    </div>
  );
}