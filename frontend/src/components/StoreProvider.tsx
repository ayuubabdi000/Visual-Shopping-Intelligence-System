"use client";

import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";

import { toStoreProduct, type StoreProduct } from "@/lib/demo-store";

// Cart and wishlist for the demo store. They live only in this browser (localStorage).
// No order, address or payment information exists anywhere.

export type CartItem = { key: string; product: StoreProduct; size: string | null; quantity: number };

type Saved = { cart: CartItem[]; wishlist: StoreProduct[] };

export const MAX_QUANTITY = 10;
const STORAGE_KEY = "muuqaal-demo-store-v1";
const EMPTY: Saved = { cart: [], wishlist: [] };

// --- A small external store, so saved data never causes a hydration mismatch ---

let saved: Saved | null = null;
const listeners = new Set<() => void>();

function isProduct(value: unknown): value is StoreProduct {
  const p = value as Record<string, unknown> | null;
  return (
    !!p &&
    typeof p.product_id === "number" &&
    ["name", "category", "article_type", "colour", "gender", "image_url"].every((field) => typeof p[field] === "string")
  );
}

/** Accepts only well-formed data: anything else in localStorage is ignored. */
function sanitize(value: unknown): Saved {
  const data = value as { cart?: unknown; wishlist?: unknown } | null;
  const cart = Array.isArray(data?.cart)
    ? data.cart.filter(
        (item): item is CartItem =>
          !!item &&
          typeof item.key === "string" &&
          isProduct(item.product) &&
          (item.size === null || typeof item.size === "string") &&
          Number.isInteger(item.quantity) &&
          item.quantity >= 1 &&
          item.quantity <= MAX_QUANTITY,
      )
    : [];
  const wishlist = Array.isArray(data?.wishlist) ? data.wishlist.filter(isProduct) : [];
  return { cart, wishlist };
}

function read(): Saved {
  if (saved) return saved;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    saved = raw ? sanitize(JSON.parse(raw)) : EMPTY;
  } catch {
    saved = EMPTY;
  }
  return saved;
}

function write(next: Saved) {
  saved = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private mode or full storage: keep the data for this visit only
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changed the cart: read it again
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      saved = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

// --- Context ------------------------------------------------------------------

type Notice = { id: number; text: string };

type StoreValue = {
  cart: CartItem[];
  wishlist: StoreProduct[];
  cartCount: number;
  addToCart: (product: StoreProduct, size: string | null, quantity: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  toggleWishlist: (product: StoreProduct) => void;
  isWished: (productId: number) => boolean;
  cartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  wishlistOpen: boolean;
  openWishlist: () => void;
  closeWishlist: () => void;
  /** The product shown in the details panel */
  detail: StoreProduct | null;
  openDetail: (product: StoreProduct) => void;
  closeDetail: () => void;
  /** A short confirmation, e.g. after adding to the cart */
  notice: Notice | null;
  dismissNotice: () => void;
};

const StoreContext = createContext<StoreValue | null>(null);

const NOTICE_MS = 3_500;

export function StoreProvider({ children }: { children: ReactNode }) {
  const { cart, wishlist } = useSyncExternalStore(subscribe, read, () => EMPTY);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [detail, setDetail] = useState<StoreProduct | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  // Hide the confirmation after a few seconds
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  const addToCart = useCallback((product: StoreProduct, size: string | null, quantity: number) => {
    const current = read();
    const key = `${product.product_id}:${size ?? "-"}`;
    const existing = current.cart.find((item) => item.key === key);
    const cart = existing
      ? current.cart.map((item) =>
          item.key === key ? { ...item, quantity: Math.min(MAX_QUANTITY, item.quantity + quantity) } : item,
        )
      : [...current.cart, { key, product: toStoreProduct(product), size, quantity: Math.min(MAX_QUANTITY, quantity) }];
    write({ ...current, cart });
    setNotice({ id: Date.now(), text: `${product.name} was added to your cart.` });
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    const current = read();
    const clamped = Math.max(1, Math.min(MAX_QUANTITY, quantity));
    write({ ...current, cart: current.cart.map((item) => (item.key === key ? { ...item, quantity: clamped } : item)) });
  }, []);

  const removeFromCart = useCallback((key: string) => {
    const current = read();
    write({ ...current, cart: current.cart.filter((item) => item.key !== key) });
  }, []);

  const toggleWishlist = useCallback((product: StoreProduct) => {
    const current = read();
    const has = current.wishlist.some((p) => p.product_id === product.product_id);
    write({
      ...current,
      wishlist: has
        ? current.wishlist.filter((p) => p.product_id !== product.product_id)
        : [...current.wishlist, toStoreProduct(product)],
    });
    setNotice({ id: Date.now(), text: has ? `Removed from your wishlist.` : `${product.name} was saved to your wishlist.` });
  }, []);

  const isWished = useCallback((productId: number) => wishlist.some((p) => p.product_id === productId), [wishlist]);

  const value: StoreValue = {
    cart,
    wishlist,
    cartCount: cart.reduce((sum, item) => sum + item.quantity, 0),
    addToCart,
    setQuantity,
    removeFromCart,
    toggleWishlist,
    isWished,
    cartOpen,
    openCart: () => setCartOpen(true),
    closeCart: () => setCartOpen(false),
    wishlistOpen,
    openWishlist: () => setWishlistOpen(true),
    closeWishlist: () => setWishlistOpen(false),
    detail,
    openDetail: setDetail,
    closeDetail: () => setDetail(null),
    notice,
    dismissNotice: () => setNotice(null),
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside <StoreProvider>");
  return value;
}
