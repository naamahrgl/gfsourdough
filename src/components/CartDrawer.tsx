import { useEffect, useRef } from 'react';
import { useStore } from '@nanostores/react';
import {
  cartItems, isCartOpen, closeCart, removeFromCart, updateQuantity, cartCount,
  type CartItem,
} from '../stores/cartStore';
import { products, type Product } from '../lib/products';
import { languages, isRtl, type Lang } from '../i18n/config';
import { useTranslations } from '../i18n/utils';
import '../styles/shop.css';

const Icon = ({ d, size = 20 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

// Works out the starter type and course language of a cart line.
// New lines have courseId like "weekly_wet_he"; older lines are matched by their id.
function describe(item: CartItem, product: Product | undefined, lang: Lang) {
  if (!product) return { variantName: undefined as string | undefined, text: item.variantLabel };

  const options = product.variantGroup?.options ?? [];
  let variant = options.find((o) => item.courseId?.startsWith(`${o.id}_`));
  if (!variant) {
    const rest = item.id.startsWith(product.id + '-') ? item.id.slice(product.id.length + 1) : '';
    variant = options.find((o) => rest === o.id || rest.startsWith(`${o.id}-`));
  }

  const cl = item.courseId ? (item.courseId.split('_').pop() as Lang) : undefined;
  const parts = [variant?.label[lang], cl && cl in languages ? languages[cl] : undefined].filter(Boolean);

  return {
    variantName: variant?.label[lang],
    text: parts.length ? parts.join(' · ') : item.variantLabel,
  };
}

export default function CartDrawer({ lang }: { lang: Lang }) {
  const t = useTranslations(lang);
  const dir = isRtl(lang) ? 'rtl' : 'ltr';
  const open = useStore(isCartOpen);
  const items = useStore(cartItems);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const money = (n: number) => `$${n.toFixed(2)}`;

  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // While open: lock page scroll, move focus in, keep Tab inside, Esc closes, restore focus on close.
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { closeCart(); return; }
      if (e.key !== 'Tab') return;
      const nodes = panelRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
      if (!nodes || !nodes.length) return;
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      before?.focus?.();
    };
  }, [open]);

  // Lines with their product + description
  const lines = items.map((item) => {
    const product = products.find((p) => p.id === item.productId);
    return { item, product, ...describe(item, product, lang) };
  });

  const hasCourse = lines.some((l) => l.item.courseId);
  const shipNotes = Array.from(
    new Set(
      lines
        .filter((l) => l.item.fulfillment !== 'digital')
        .map((l) => (l.variantName ? t('cart.shipNote').replace('{type}', l.variantName) : t('cart.shipNoteGeneric')))
    )
  );

  return (
    <>
      <div className={`cd-overlay${open ? ' is-open' : ''}`} onClick={closeCart} aria-hidden="true" />
      <aside
        ref={panelRef}
        className={`cd-panel${open ? ' is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={t('cart.label')}
        dir={dir}
        inert={!open}
      >
        <div className="cd-head">
          <h2 className="f-head cd-title">
            {t('cart.title')}{items.length > 0 && ` (${cartCount(items)})`}
          </h2>
          <button ref={closeRef} type="button" className="cd-close" onClick={closeCart} aria-label={t('cart.close')}>
            <Icon d="M6 6l12 12M18 6L6 18" size={26} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="cd-empty">
            <div className="cd-empty-art"><img src="/brand/starter-sticker.png" alt="" /></div>
            <h3 className="f-head">{t('cart.emptyTitle')}</h3>
            <p className="cd-sub2">{t('cart.emptyHungry')}</p>
            <a href={`/${lang}/courses/`} className="btn btn-primary btn-lg" onClick={closeCart}>{t('cart.seeKit')}</a>
            <a href={`/${lang}/recipes/`} className="cd-link" onClick={closeCart}>{t('cart.browseRecipes')}</a>
          </div>
        ) : (
          <>
            <div className="cd-scroll">
              <ul className="cd-list">
                {lines.map(({ item, product, text }) => {
                  const name = product ? product.name[lang] : item.name;
                  const image = product?.image ?? item.image;
                  const placeholder = !!image && image.startsWith('/brand/');
                  const physical = item.fulfillment !== 'digital';
                  const tagText = item.pickupOnly
                    ? t('product.pickupOnly')
                    : item.fulfillment === 'digital' ? t('product.digital') : t('product.hybrid');
                  return (
                    <li key={item.id} className="cd-item">
                      <div className="cd-thumb">
                        {image && <img src={image} alt="" className={placeholder ? 'is-placeholder' : undefined} />}
                      </div>
                      <div className="cd-info">
                        <div className="cd-top">
                          <p className="cd-name">{name}</p>
                          <p className="cd-price" dir="ltr">{money(item.price * item.quantity)}</p>
                        </div>
                        {text && <p className="cd-var">{text}</p>}
                        <span className="pill pill-sm cd-tag">
                          {physical && <Icon d="M2 6h11v10H2zM13 9h4l3 3v4h-7" size={16} />}
                          {tagText}
                        </span>
                        <div className="cd-actions">
                          <div className="cd-qty" role="group" aria-label={t('cart.quantity')}>
                            <button type="button" className="cd-qbtn" aria-label={t('cart.decrease')} onClick={() => updateQuantity(item.id, item.quantity - 1)}>
                              <Icon d="M6 12h12" />
                            </button>
                            <span className="cd-qnum" aria-live="polite">{item.quantity}</span>
                            <button type="button" className="cd-qbtn" aria-label={t('cart.increase')} onClick={() => updateQuantity(item.id, item.quantity + 1)}>
                              <Icon d="M12 6v12M6 12h12" />
                            </button>
                          </div>
                          <button type="button" className="cd-remove" aria-label={t('cart.removeItem').replace('{name}', name)} onClick={() => removeFromCart(item.id)}>
                            <Icon d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" size={18} />
                            {t('cart.remove')}
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {(hasCourse || shipNotes.length > 0) && (
                <div className="cd-note">
                  <Icon d="M3 7h12a2 2 0 012 2v6a2 2 0 01-2 2H3zM17 11l4-2v6l-4-2" size={20} />
                  <div>
                    {hasCourse && <p>{t('cart.lessonsNote')}</p>}
                    {shipNotes.map((n) => <p key={n}>{n}</p>)}
                  </div>
                </div>
              )}
            </div>

            <div className="cd-foot">
              <div className="cd-sub">
                <span>{t('cart.subtotal')}</span>
                <span className="f-head cd-subtotal" dir="ltr">{money(subtotal)}</span>
              </div>
              <p className="cd-fine">{t('cart.shippingNote')}</p>
              {/* Checkout is built in a later step. */}
              <button type="button" className="btn btn-primary btn-xl btn-block">
                <Icon d="M6 11V8a6 6 0 0112 0v3M5 11h14v10H5z" size={22} />
                <span dir="ltr">{t('cart.checkout')} · {money(subtotal)}</span>
              </button>
              <button type="button" className="cd-link" onClick={closeCart}>{t('cart.continue')}</button>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
