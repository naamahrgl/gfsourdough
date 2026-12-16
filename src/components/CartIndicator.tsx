import { useStore } from '@nanostores/react';
import { cartItems, cartCount } from '../stores/cartStore';

// Small blush badge with the number of items. Hidden when the cart is empty.
export default function CartIndicator() {
  const items = useStore(cartItems);
  const count = cartCount(items);

  if (count === 0) return null;

  return (
    <span className="hd-badge" aria-hidden="true">
      {count > 9 ? '9+' : count}
    </span>
  );
}
