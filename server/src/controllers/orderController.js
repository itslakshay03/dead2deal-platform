import { orderRepository } from '../repositories/orderRepository.js';
import { inventoryRepository } from '../repositories/inventoryRepository.js';
import { notificationRepository } from '../repositories/notificationRepository.js';
import { orderSchema, orderStatusSchema } from '../validators/marketplaceValidators.js';

export async function getOrders(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
    const skip = (page - 1) * limit;

    let buyerId = undefined;
    let sellerId = undefined;

    if (req.user.role === 'BUYER') {
      buyerId = req.user.id;
    } else if (req.user.role === 'SELLER') {
      sellerId = req.user.id;
    } else if (req.user.role === 'ADMIN') {
      if (req.query.buyerId) buyerId = req.query.buyerId;
      if (req.query.sellerId) sellerId = req.query.sellerId;
    }

    const { orders, total } = await orderRepository.findMany({
      buyerId,
      sellerId,
      status: req.query.status,
      skip,
      limit,
    });

    const totalPages = Math.ceil(total / limit) || 1;

    res.status(200).json({
      success: true,
      orders,
      total,
      page,
      limit,
      totalPages,
    });
  } catch (err) {
    next(err);
  }
}

export async function getOrderById(req, res, next) {
  try {
    const { id } = req.params;
    const order = await orderRepository.findById(id, { includeRelations: true });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const isParty =
      req.user.role === 'ADMIN' ||
      order.buyerId === req.user.id ||
      order.sellerId === req.user.id;

    if (!isParty) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You do not have permission to view this order.',
      });
    }

    res.status(200).json({
      success: true,
      order,
    });
  } catch (err) {
    next(err);
  }
}

export async function createOrder(req, res, next) {
  try {
    const validatedData = orderSchema.parse(req.body);

    // If an offerId is provided, prevent duplicate order creations idempotently
    if (validatedData.offerId) {
      const existing = await orderRepository.findByOfferId(validatedData.offerId);
      if (existing) {
        return res.status(201).json({
          success: true,
          message: 'Order placed successfully.',
          order: existing,
        });
      }
    }

    const item = await inventoryRepository.findById(validatedData.inventoryItemId, { includeSeller: false });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Associated inventory item not found.',
      });
    }

    const buyerId = req.user.id;
    const sellerId = item.sellerId;

    if (sellerId === buyerId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot place an order on your own inventory.',
      });
    }

    const newOrder = await orderRepository.create({
      buyerId,
      sellerId,
      inventoryItemId: item.id,
      quantity: validatedData.quantity,
      totalAmount: validatedData.totalAmount,
      status: 'PROCESSING',
      escrowStatus: 'ESCROW_SECURED',
      shippingAddress: validatedData.shippingAddress || '',
      offerId: validatedData.offerId || null,
    });

    // Reduce inventory quantity
    await inventoryRepository.decrementQuantity(item.id, validatedData.quantity).catch(() => null);

    // Notify seller
    await notificationRepository.create({
      userId: sellerId,
      type: 'ORDER_RECEIVED',
      title: 'New B2B Order Received!',
      message: `Order #${newOrder.id.slice(0, 8)} received for ${validatedData.quantity} units of ${item.title || item.productName}.`,
    }).catch(() => null);

    res.status(201).json({
      success: true,
      message: 'Order placed successfully.',
      order: newOrder,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateOrderStatus(req, res, next) {
  try {
    const { id } = req.params;
    const validatedData = orderStatusSchema.parse(req.body);

    const order = await orderRepository.findById(id, { includeRelations: false });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const isParty =
      req.user.role === 'ADMIN' ||
      order.buyerId === req.user.id ||
      order.sellerId === req.user.id;

    if (!isParty) {
      return res.status(403).json({ success: false, message: 'Forbidden.' });
    }

    const updateData = {};

    // Seller permissions: update tracking, carrier, fulfillment status, transit
    if (req.user.role === 'SELLER' || req.user.role === 'ADMIN') {
      if (validatedData.carrier) updateData.carrier = validatedData.carrier;
      if (validatedData.trackingNumber) updateData.trackingNumber = validatedData.trackingNumber;
      if (validatedData.fulfillmentStatus) updateData.fulfillmentStatus = validatedData.fulfillmentStatus;
      if (validatedData.status) updateData.status = validatedData.status;
    }

    // Buyer permissions: mark completed upon satisfactory delivery
    if (req.user.role === 'BUYER') {
      if (validatedData.status === 'COMPLETED' || validatedData.status === 'CANCELLED') {
        updateData.status = validatedData.status;
      }
    }

    const updated = await orderRepository.updateStatus(id, updateData);

    res.status(200).json({
      success: true,
      message: 'Order updated successfully.',
      order: updated,
    });
  } catch (err) {
    next(err);
  }
}
