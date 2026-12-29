import { db } from '../config/db.js';

const productInclude = {
  inventoryItem: {
    include: {
      seller: { include: { company: true } },
    },
  },
};

export const commerceRepository = {
  listCart(userId) {
    return db.cartItem.findMany({
      where: { userId },
      include: productInclude,
      orderBy: { createdAt: 'desc' },
    });
  },

  upsertCartItem(userId, inventoryItemId, quantity) {
    return db.cartItem.upsert({
      where: { userId_inventoryItemId: { userId, inventoryItemId } },
      update: { quantity },
      create: { userId, inventoryItemId, quantity },
      include: productInclude,
    });
  },

  removeCartItem(userId, inventoryItemId) {
    return db.cartItem.deleteMany({ where: { userId, inventoryItemId } });
  },

  clearCart(userId) {
    return db.cartItem.deleteMany({ where: { userId } });
  },

  listWishlist(userId) {
    return db.wishlistItem.findMany({
      where: { userId },
      include: productInclude,
      orderBy: { createdAt: 'desc' },
    });
  },

  addWishlistItem(userId, inventoryItemId) {
    return db.wishlistItem.upsert({
      where: { userId_inventoryItemId: { userId, inventoryItemId } },
      update: {},
      create: { userId, inventoryItemId },
      include: productInclude,
    });
  },

  removeWishlistItem(userId, inventoryItemId) {
    return db.wishlistItem.deleteMany({ where: { userId, inventoryItemId } });
  },
};

export default commerceRepository;
