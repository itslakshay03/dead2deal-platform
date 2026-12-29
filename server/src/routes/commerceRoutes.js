import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import {
  addWishlistItem,
  clearCart,
  getCart,
  getWishlist,
  removeCartItem,
  removeWishlistItem,
  setCartItem,
} from '../controllers/commerceController.js';

const router = Router();
router.use(requireAuth, requireRole('BUYER'));

router.get('/cart', getCart);
router.put('/cart/items', setCartItem);
router.delete('/cart/items/:inventoryItemId', removeCartItem);
router.delete('/cart', clearCart);
router.get('/wishlist', getWishlist);
router.put('/wishlist/items', addWishlistItem);
router.delete('/wishlist/items/:inventoryItemId', removeWishlistItem);

export default router;
