import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { commerceService } from '../services/commerceService';

const CommerceContext = createContext(null);
const CART_KEY = 'dead2deal_cart';
const WISHLIST_KEY = 'dead2deal_wishlist';

function userStorageKey(key, userId) {
  return `${key}_${userId}`;
}

function readUserState(key, userId) {
  if (!userId) return [];
  try {
    const value = localStorage.getItem(userStorageKey(key, userId));
    return value ? JSON.parse(value) : [];
  } catch {
    return [];
  }
}

function writeUserState(key, userId, value) {
  if (!userId) return;
  try {
    localStorage.setItem(userStorageKey(key, userId), JSON.stringify(value));
  } catch (error) {
    console.warn(`Unable to persist commerce state for ${key}:`, error);
  }
}

function mergeCartItems(localItems, remoteItems) {
  const itemsByProduct = new Map();
  [...localItems, ...remoteItems].forEach((item) => {
    if (item?.product?.id) itemsByProduct.set(item.product.id, item);
  });
  return Array.from(itemsByProduct.values());
}

function mergeWishlistItems(localItems, remoteItems) {
  const itemsById = new Map();
  [...localItems, ...remoteItems].forEach((item) => {
    if (item?.id) itemsById.set(item.id, item);
  });
  return Array.from(itemsById.values());
}

// The marketplace still contains legacy static listings whose IDs are not
// present in the API database. Keep those items local instead of sending a
// request that the backend must reject.
function canSyncProduct(productId) {
  return Boolean(productId) && !String(productId).startsWith('prod_');
}

export function CommerceProvider({ children }) {
  const { isAuthenticated, isBuyer, user } = useAuth();
  const databaseBacked = isAuthenticated && isBuyer;
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [isCommerceLoading, setIsCommerceLoading] = useState(false);
  const [commerceError, setCommerceError] = useState('');
  const [loadedUserId, setLoadedUserId] = useState(null);
  const requestIdRef = useRef(0);
  const cartMutationRef = useRef(new Map());
  const wishlistMutationRef = useRef(new Map());

  const nextMutation = (ref, productId) => {
    const version = (ref.current.get(productId) || 0) + 1;
    ref.current.set(productId, version);
    return version;
  };

  const refreshCommerce = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    if (!databaseBacked || !user?.id) {
      setCart([]);
      setWishlist([]);
      setLoadedUserId(null);
      return;
    }

    const localCart = readUserState(CART_KEY, user.id);
    const localWishlist = readUserState(WISHLIST_KEY, user.id);
    setIsCommerceLoading(true);
    setCommerceError('');
    try {
      const [cartResponse, wishlistResponse] = await Promise.all([
        commerceService.getCart(),
        commerceService.getWishlist(),
      ]);
      if (requestId !== requestIdRef.current) return;
      setCart(mergeCartItems(localCart, cartResponse.items || []));
      setWishlist(mergeWishlistItems(localWishlist, wishlistResponse.items || []));
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      setCart(localCart);
      setWishlist(localWishlist);
      setCommerceError(error.message || 'Unable to load your cart and wishlist.');
    } finally {
      if (requestId === requestIdRef.current) {
        setLoadedUserId(user.id);
        setIsCommerceLoading(false);
      }
    }
  }, [databaseBacked, user?.id]);

  useEffect(() => {
    if (databaseBacked) {
      setCart([]);
      setWishlist([]);
      setLoadedUserId(null);
      refreshCommerce();
    } else {
      requestIdRef.current += 1;
      cartMutationRef.current.clear();
      wishlistMutationRef.current.clear();
      setCart([]);
      setWishlist([]);
      setLoadedUserId(null);
      setIsCommerceLoading(false);
      setCommerceError('');
    }
  }, [databaseBacked, user?.id, refreshCommerce]);

  useEffect(() => {
    if (databaseBacked && loadedUserId === user?.id) {
      writeUserState(CART_KEY, user.id, cart);
    }
  }, [cart, databaseBacked, loadedUserId, user?.id]);

  useEffect(() => {
    if (databaseBacked && loadedUserId === user?.id) {
      writeUserState(WISHLIST_KEY, user.id, wishlist);
    }
  }, [wishlist, databaseBacked, loadedUserId, user?.id]);

  const addToCart = useCallback(async (product, qty = null) => {
    if (!databaseBacked) return false;
    const mutationVersion = nextMutation(cartMutationRef, product.id);
    const existing = cart.find((item) => item.product.id === product.id);
    const requested = qty || product.moq || 1;
    const quantity = existing ? existing.quantity + requested : requested;

    // Update the shared panel state first so the cart badge and page respond
    // immediately, even when the API is offline or this is a static listing.
    setCart((current) => {
      const currentItem = current.find((item) => item.product.id === product.id);
      const nextQuantity = currentItem ? currentItem.quantity + requested : requested;
      return currentItem
        ? current.map((item) => item.product.id === product.id ? { ...item, quantity: nextQuantity } : item)
        : [...current, { product, quantity: nextQuantity, addedAt: new Date().toISOString() }];
    });

    if (databaseBacked && canSyncProduct(product.id)) {
      try {
        const response = await commerceService.setCartItem(product.id, quantity);
        if (cartMutationRef.current.get(product.id) !== mutationVersion) return false;
        setCart((current) => {
          const withoutProduct = current.filter((item) => item.product.id !== product.id);
          return [...withoutProduct, response.item];
        });
        setCommerceError('');
      } catch (error) {
        setCommerceError(error.message || 'Cart saved on this device; account sync is temporarily unavailable.');
      }
    }
    return true;
  }, [cart, databaseBacked]);

  const removeFromCart = useCallback(async (productId) => {
    const mutationVersion = nextMutation(cartMutationRef, productId);
    const shouldSync = databaseBacked && canSyncProduct(productId);
    setCart((current) => current.filter((item) => item.product.id !== productId));
    if (shouldSync) {
      try {
        await commerceService.removeCartItem(productId);
        if (cartMutationRef.current.get(productId) !== mutationVersion) return false;
        setCommerceError('');
      } catch (error) {
        setCommerceError(error.message || 'Item removed on this device; account sync is temporarily unavailable.');
      }
    }
    return true;
  }, [databaseBacked]);

  const updateCartQuantity = useCallback(async (productId, quantity) => {
    if (quantity <= 0) return removeFromCart(productId);
    const mutationVersion = nextMutation(cartMutationRef, productId);
    setCart((current) => current.map((item) => item.product.id === productId ? { ...item, quantity } : item));
    if (databaseBacked && canSyncProduct(productId)) {
      try {
        const response = await commerceService.setCartItem(productId, quantity);
        if (cartMutationRef.current.get(productId) !== mutationVersion) return false;
        setCart((current) => current.map((item) => item.product.id === productId ? response.item : item));
        setCommerceError('');
      } catch (error) {
        setCommerceError(error.message || 'Quantity saved on this device; account sync is temporarily unavailable.');
      }
    }
  }, [databaseBacked, removeFromCart]);

  const clearCart = useCallback(async () => {
    cartMutationRef.current.clear();
    setCart([]);
    if (databaseBacked) {
      try {
        await commerceService.clearCart();
        setCommerceError('');
      } catch (error) {
        setCommerceError(error.message || 'Cart cleared on this device; account sync is temporarily unavailable.');
      }
    }
  }, [databaseBacked]);

  const addToWishlist = useCallback(async (product) => {
    if (!databaseBacked) return false;
    if (wishlist.some((item) => item.id === product.id)) return;
    const mutationVersion = nextMutation(wishlistMutationRef, product.id);
    setWishlist((current) => current.some((item) => item.id === product.id) ? current : [...current, product]);
    if (databaseBacked && canSyncProduct(product.id)) {
      try {
        const response = await commerceService.addWishlistItem(product.id);
        if (wishlistMutationRef.current.get(product.id) !== mutationVersion) return false;
        setWishlist((current) => current.map((item) => item.id === product.id ? response.item : item));
        setCommerceError('');
      } catch (error) {
        setCommerceError(error.message || 'Wishlist saved on this device; account sync is temporarily unavailable.');
      }
    }
    return true;
  }, [wishlist, databaseBacked]);

  const removeFromWishlist = useCallback(async (productId) => {
    const mutationVersion = nextMutation(wishlistMutationRef, productId);
    setWishlist((current) => current.filter((item) => item.id !== productId));
    if (databaseBacked && canSyncProduct(productId)) {
      try {
        await commerceService.removeWishlistItem(productId);
        if (wishlistMutationRef.current.get(productId) !== mutationVersion) return false;
        setCommerceError('');
      } catch (error) {
        setCommerceError(error.message || 'Wishlist updated on this device; account sync is temporarily unavailable.');
      }
    }
    return true;
  }, [databaseBacked]);

  const isInCart = useCallback((productId) => cart.some((item) => item.product.id === productId), [cart]);
  const isInWishlist = useCallback((productId) => wishlist.some((item) => item.id === productId), [wishlist]);

  const toggleWishlist = useCallback((product) => (
    isInWishlist(product.id) ? removeFromWishlist(product.id) : addToWishlist(product)
  ), [addToWishlist, isInWishlist, removeFromWishlist]);

  const toggleCart = useCallback((product, quantity = null) => (
    isInCart(product.id) ? removeFromCart(product.id) : addToCart(product, quantity)
  ), [addToCart, isInCart, removeFromCart]);

  const moveToCart = useCallback(async (productId) => {
    const product = wishlist.find((item) => item.id === productId);
    if (!product) return;
    await addToCart(product, product.moq || 1);
    await removeFromWishlist(productId);
  }, [wishlist, addToCart, removeFromWishlist]);

  const value = useMemo(() => ({
    cart,
    // What is in the cart, not how much of it: five kilograms of one listing is one line, and the
    // cart used to call that "5 items". The unit total is kept separately for the places that ask
    // for a quantity.
    cartCount: cart.length,
    cartUnits: cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
    cartUniqueCount: cart.length,
    cartSubtotal: cart.reduce((sum, item) => sum + Number(item.product.pricePerUnit) * item.quantity, 0),
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    toggleCart,
    isInCart,
    wishlist,
    wishlistCount: wishlist.length,
    addToWishlist,
    removeFromWishlist,
    toggleWishlist,
    isInWishlist,
    moveToCart,
    isCommerceLoading,
    commerceError,
    databaseBacked,
    refreshCommerce,
  }), [cart, wishlist, addToCart, removeFromCart, updateCartQuantity, clearCart, toggleCart, isInCart,
    addToWishlist, removeFromWishlist, toggleWishlist, isInWishlist, moveToCart,
    isCommerceLoading, commerceError, databaseBacked, refreshCommerce]);

  return <CommerceContext.Provider value={value}>{children}</CommerceContext.Provider>;
}

export function useCommerce() {
  const context = useContext(CommerceContext);
  if (!context) throw new Error('useCommerce must be used within a CommerceProvider');
  return context;
}
