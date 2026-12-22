"use client";

import { useState, type ReactNode } from "react";

import { CloseIcon, MinusIcon, PlusIcon } from "@/components/icons";
import Sheet from "@/components/Sheet";
import { MAX_QUANTITY, useStore } from "@/components/StoreProvider";
import { imageUrl } from "@/lib/api";
import { demoPrice, formatPrice, type StoreProduct } from "@/lib/demo-store";

/** Shared frame for the cart and wishlist panels. */
function Panel({ titleId, title, onClose, children, footer }: {
  titleId: string;
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between border-b border-rule-soft px-5 py-4">
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="grid h-10 w-10 place-items-center rounded-full text-espresso hover:bg-panel hover:text-accent"
        >
          <CloseIcon />
        </button>
      </header>
      <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
      {footer && <footer className="border-t border-rule-soft px-5 py-4">{footer}</footer>}
    </div>
  );
}

function Thumb({ product }: { product: StoreProduct }) {
  return (
    <span className="block h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-plate">
      {/* eslint-disable-next-line @next/next/no-img-element -- images are served by the FastAPI backend */}
      <img src={imageUrl(product.image_url)} alt="" className="h-full w-full object-contain p-2 mix-blend-multiply" />
    </span>
  );
}

const CART_TITLE = "cart-title";

export default function CartDrawer() {
  const { cart, cartCount, cartOpen, closeCart, setQuantity, removeFromCart } = useStore();
  const [checkoutTried, setCheckoutTried] = useState(false);

  const subtotal = cart.reduce((sum, item) => sum + (demoPrice(item.product) ?? 0) * item.quantity, 0);

  function close() {
    setCheckoutTried(false);
    closeCart();
  }

  return (
    <Sheet open={cartOpen} onClose={close} labelledBy={CART_TITLE} variant="side">
      <Panel
        titleId={CART_TITLE}
        title={
          <>
            Your cart <span className="tabular font-normal text-muted">({cartCount})</span>
          </>
        }
        onClose={close}
        footer={
          cart.length > 0 && (
            <div className="flex flex-col gap-3">
              <p className="flex items-baseline justify-between text-sm">
                <span className="text-muted">Subtotal (demo prices)</span>
                <span className="tabular text-lg font-semibold">{formatPrice(subtotal)}</span>
              </p>
              {checkoutTried && (
                <p role="alert" className="rounded-xl border border-caution/35 bg-caution-tint px-4 py-3 text-sm text-caution-ink">
                  This is a demo store. Checkout is disabled.
                </p>
              )}
              <button type="button" onClick={() => setCheckoutTried(true)} className="btn-primary">
                Checkout
              </button>
            </div>
          )
        }
      >
        {cart.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">Your cart is empty.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-rule-soft">
            {cart.map((item) => {
              const price = demoPrice(item.product) ?? 0;
              return (
                <li key={item.key} className="flex gap-4 py-4 first:pt-0">
                  <Thumb product={item.product} />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="line-clamp-2 text-sm font-medium">{item.product.name}</p>
                    <p className="text-xs text-muted">
                      {item.size ? `Size ${item.size} · ` : ""}
                      <span className="tabular">{formatPrice(price)}</span> each
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-3">
                      <div className="flex items-center rounded-lg border border-rule">
                        <button
                          type="button"
                          onClick={() => setQuantity(item.key, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          aria-label={`Decrease quantity of ${item.product.name}`}
                          className="grid h-9 w-9 place-items-center disabled:text-faint"
                        >
                          <MinusIcon />
                        </button>
                        <span className="tabular w-7 text-center text-sm">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => setQuantity(item.key, item.quantity + 1)}
                          disabled={item.quantity >= MAX_QUANTITY}
                          aria-label={`Increase quantity of ${item.product.name}`}
                          className="grid h-9 w-9 place-items-center disabled:text-faint"
                        >
                          <PlusIcon />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        className="text-sm text-accent hover:text-accent-deep hover:underline"
                        aria-label={`Remove ${item.product.name} from cart`}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </Sheet>
  );
}

const WISHLIST_TITLE = "wishlist-title";

export function WishlistDrawer({ onView }: { onView: (product: StoreProduct) => void }) {
  const { wishlist, wishlistOpen, closeWishlist, toggleWishlist } = useStore();

  return (
    <Sheet open={wishlistOpen} onClose={closeWishlist} labelledBy={WISHLIST_TITLE} variant="side">
      <Panel
        titleId={WISHLIST_TITLE}
        title={
          <>
            Wishlist <span className="tabular font-normal text-muted">({wishlist.length})</span>
          </>
        }
        onClose={closeWishlist}
      >
        {wishlist.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">Tap the heart on any product to save it here.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-rule-soft">
            {wishlist.map((product) => {
              const price = demoPrice(product);
              return (
                <li key={product.product_id} className="flex gap-4 py-4 first:pt-0">
                  <Thumb product={product} />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="line-clamp-2 text-sm font-medium">{product.name}</p>
                    <p className="tabular text-xs text-muted">{price === null ? "Not for sale" : formatPrice(price)}</p>
                    <div className="mt-1 flex gap-4 text-sm">
                      <button
                        type="button"
                        onClick={() => {
                          closeWishlist();
                          onView(product);
                        }}
                        className="text-accent hover:text-accent-deep hover:underline"
                        aria-label={`View ${product.name}`}
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(product)}
                        className="text-accent hover:text-accent-deep hover:underline"
                        aria-label={`Remove ${product.name} from wishlist`}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </Sheet>
  );
}
