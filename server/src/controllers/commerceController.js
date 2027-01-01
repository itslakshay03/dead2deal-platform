import { z } from 'zod';
import { commerceRepository } from '../repositories/commerceRepository.js';
import { inventoryRepository } from '../repositories/inventoryRepository.js';
import { toPublicProduct } from './productController.js';

const itemIdSchema = z.object({ inventoryItemId: z.string().min(1) });
const cartItemSchema = itemIdSchema.extend({ quantity: z.coerce.number().int().positive() });

function mapCartItem(item) {
  return {
    id: item.id,
    quantity: item.quantity,
    addedAt: item.createdAt,
    product: toPublicProduct(item.inventoryItem),
  };
}

function mapWishlistItem(item) {
  return toPublicProduct(item.inventoryItem);
}

async function requireActiveItem(inventoryItemId, res) {
  const item = await inventoryRepository.findById(inventoryItemId, { includeSeller: false });
  if (!item || item.status !== 'ACTIVE') {
    res.status(404).json({ success: false, message: 'Active marketplace item not found.' });
    return null;
  }
  return item;
}

export async function getCart(req, res, next) {
  try {
    const items = await commerceRepository.listCart(req.user.id);
    res.json({ success: true, items: items.map(mapCartItem) });
  } catch (error) { next(error); }
}

export async function setCartItem(req, res, next) {
  try {
    const { inventoryItemId, quantity } = cartItemSchema.parse(req.body);
    const inventoryItem = await requireActiveItem(inventoryItemId, res);
    if (!inventoryItem) return;
    if (quantity < inventoryItem.moq || quantity > inventoryItem.quantity) {
      return res.status(400).json({
        success: false,
        message: `Quantity must be between MOQ ${inventoryItem.moq} and available stock ${inventoryItem.quantity}.`,
      });
    }
    const item = await commerceRepository.upsertCartItem(req.user.id, inventoryItemId, quantity);
    res.json({ success: true, item: mapCartItem(item) });
  } catch (error) { next(error); }
}

export async function removeCartItem(req, res, next) {
  try {
    const { count } = await commerceRepository.removeCartItem(req.user.id, req.params.inventoryItemId);
    // Nothing removed means the item is not in this cart: either it was never added, or it sits
    // in someone else's cart. Both answer 404, so the client never reports "removed" for an item
    // that is still there, and it cannot learn whose cart holds it.
    if (!count) {
      return res.status(404).json({ success: false, message: 'That item is not in your cart.' });
    }
    res.json({ success: true });
  } catch (error) { next(error); }
}

export async function clearCart(req, res, next) {
  try {
    await commerceRepository.clearCart(req.user.id);
    res.json({ success: true });
  } catch (error) { next(error); }
}

export async function getWishlist(req, res, next) {
  try {
    const items = await commerceRepository.listWishlist(req.user.id);
    res.json({ success: true, items: items.map(mapWishlistItem) });
  } catch (error) { next(error); }
}

export async function addWishlistItem(req, res, next) {
  try {
    const { inventoryItemId } = itemIdSchema.parse(req.body);
    const inventoryItem = await requireActiveItem(inventoryItemId, res);
    if (!inventoryItem) return;
    const item = await commerceRepository.addWishlistItem(req.user.id, inventoryItemId);
    res.json({ success: true, item: mapWishlistItem(item) });
  } catch (error) { next(error); }
}

export async function removeWishlistItem(req, res, next) {
  try {
    const { count } = await commerceRepository.removeWishlistItem(req.user.id, req.params.inventoryItemId);
    // Same rule as the cart: a remove that removed nothing is a 404, not a success.
    if (!count) {
      return res.status(404).json({ success: false, message: 'That item is not in your wishlist.' });
    }
    res.json({ success: true });
  } catch (error) { next(error); }
}
