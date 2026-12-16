import { useState } from 'react';
import type { Product } from '../lib/products';
import type { Lang } from '../i18n/config';
import { languages } from '../i18n/config';
import { useTranslations } from '../i18n/utils';
import { addToCart } from '../stores/cartStore';
import '../styles/shop.css';

const Chevron = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 9l6 6 6-6" />
  </svg>
);

const TruckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 6h11v10H2zM13 9h4l3 3v4h-7" /><circle cx="7" cy="18" r="1.6" /><circle cx="17" cy="18" r="1.6" />
  </svg>
);

export default function ProductCard({ product, lang }: { product: Product; lang: Lang }) {
  const t = useTranslations(lang);
  const hasVariants = !!product.variantGroup;
  const [selectedVariant, setSelectedVariant] = useState(
    hasVariants ? product.variantGroup!.options[0].id : undefined
  );
  const hasLangOption = !!product.courseLanguages?.length;
  const [courseLang, setCourseLang] = useState<Lang>(
    product.courseLanguages?.includes(lang) ? lang : product.courseLanguages?.[0] ?? lang
  );
  const langLabel = t('product.courseLanguage');

  const variant = hasVariants
    ? product.variantGroup!.options.find((o) => o.id === selectedVariant)
    : undefined;

  const finalPrice = product.price + (variant?.priceModifier || 0);

  const handleAddToCart = () => {
    addToCart({
      id: [product.id, variant?.id, hasLangOption ? courseLang : undefined]
        .filter(Boolean)
        .join('-'),
      productId: product.id,
      name: product.name[lang],
      price: finalPrice,
      image: product.image,
      fulfillment: product.fulfillment,
      pickupOnly: product.pickupOnly,
      courseId: hasLangOption ? `${variant?.id ?? product.id}_${courseLang}` : undefined,
      // Values only, e.g. "living sourdough · English"
      variantLabel:
        [variant ? variant.label[lang] : null, hasLangOption ? languages[courseLang] : null]
          .filter(Boolean)
          .join(' · ') || undefined,
    });
  };

  const isPlaceholder = product.image.startsWith('/brand/');
  const tag =
    product.pickupOnly ? { text: t('product.pickupOnly'), physical: true }
    : product.fulfillment === 'digital' ? { text: t('product.digital'), physical: false }
    : product.fulfillment === 'hybrid' ? { text: t('product.hybrid'), physical: true }
    : null;

  return (
    <article className="card pc">
      <div className="pc-img">
        <div className="pc-photo">
          <img src={product.image} alt="" className={isPlaceholder ? 'is-placeholder' : undefined} />
        </div>
        {tag && (
          <span className="pill pc-tag">
            {tag.physical && <TruckIcon />}
            {tag.text}
          </span>
        )}
      </div>

      <div className="pc-body">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <h3 className="f-head pc-name">{product.name[lang]}</h3>
          <p className="pc-desc">{product.description[lang]}</p>
        </div>

        {(hasVariants || hasLangOption) && (
          <div className="pc-opts">
            {hasVariants && (
              <span className="sel">
                <select
                  value={selectedVariant}
                  onChange={(e) => setSelectedVariant(e.target.value)}
                  aria-label={product.variantGroup!.label[lang]}
                >
                  {product.variantGroup!.options.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label[lang]}
                      {opt.priceModifier ? ` (+$${opt.priceModifier})` : ''}
                    </option>
                  ))}
                </select>
                <Chevron />
              </span>
            )}
            {hasLangOption && (
              <span className="sel">
                <select
                  value={courseLang}
                  onChange={(e) => setCourseLang(e.target.value as Lang)}
                  aria-label={langLabel}
                >
                  {product.courseLanguages!.map((l) => (
                    <option key={l} value={l}>{languages[l]}</option>
                  ))}
                </select>
                <Chevron />
              </span>
            )}
          </div>
        )}

        <div className="pc-buy">
          <div>
            <div className="f-head pc-price" dir="ltr" style={{ textAlign: 'start' }}>${finalPrice.toFixed(2)}</div>
            <div className="pc-note">{t('product.oneTime')}</div>
          </div>
          <button type="button" className="btn btn-primary btn-lg" onClick={handleAddToCart}>
            {t('product.addToCart')}
          </button>
        </div>
      </div>
    </article>
  );
}
