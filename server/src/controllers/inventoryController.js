import { db } from '../config/db.js';
import { inventoryRepository } from '../repositories/inventoryRepository.js';
import { assetsOfInventoryItem, releaseAssets } from '../services/assetCleanupService.js';
import { computeInventoryIntelligence, computeBuyerMatches } from '../services/inventoryIntelligence.js';
import { inventorySchema, inventoryUpdateSchema, inventoryStatusSchema } from '../validators/marketplaceValidators.js';
import { auditLogRepository } from '../repositories/auditLogRepository.js';

function normalizeInventoryMoney(item) {
  if (!item) return item;
  return {
    ...item,
    unitPrice: Number(item.unitPrice),
    originalPrice: item.originalPrice == null ? null : Number(item.originalPrice),
    listingPrice: item.listingPrice == null ? null : Number(item.listingPrice),
    minPrice: item.minPrice == null ? null : Number(item.minPrice),
  };
}

export async function getSellerInventory(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
    const skip = (page - 1) * limit;

    // Strict ownership: sellers only see their own inventory
    const sellerId = req.user.role === 'ADMIN' && req.query.sellerId ? req.query.sellerId : req.user.id;

    const { items, total } = await inventoryRepository.findSellerInventory({
      sellerId,
      status: req.query.status,
      category: req.query.category,
      condition: req.query.condition,
      search: req.query.search,
      skip,
      limit,
    });

    const totalPages = Math.ceil(total / limit) || 1;

    res.status(200).json({
      success: true,
      items: items.map(normalizeInventoryMoney),
      total,
      page,
      limit,
      totalPages,
    });
  } catch (err) {
    next(err);
  }
}

export async function getInventoryItemById(req, res, next) {
  try {
    const { id } = req.params;
    const item = await inventoryRepository.findById(id, { includeSeller: true });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Inventory item not found.',
      });
    }

    // Ownership check: seller can only view their own inventory (unless ADMIN)
    if (req.user.role !== 'ADMIN' && item.sellerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You do not have permission to view another seller’s private inventory.',
      });
    }

    res.status(200).json({
      success: true,
      item: normalizeInventoryMoney(item),
    });
  } catch (err) {
    next(err);
  }
}

export async function createInventoryItem(req, res, next) {
  try {
    const body = { ...req.body };
    // One field, three spellings in the wild; the database has one column.
    if (!body.hsnCode) body.hsnCode = body.hsn || body.hsnSac || body.hsn_sac || undefined;
    const validatedData = inventorySchema.parse(body);

    const newItem = await inventoryRepository.create({
      ...validatedData,
      sellerId: req.user.id,
      companyId: req.user.companyId || null,
    });

    res.status(201).json({
      success: true,
      message: 'Inventory item created successfully.',
      item: normalizeInventoryMoney(newItem),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateInventoryItem(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await inventoryRepository.findById(id, { includeSeller: false });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Inventory item not found.',
      });
    }

    // Strict ownership verification
    if (existing.sellerId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You cannot modify an inventory item belonging to another seller.',
      });
    }

    const updateBody = { ...req.body };
    if (!updateBody.hsnCode) updateBody.hsnCode = updateBody.hsn || updateBody.hsnSac || updateBody.hsn_sac || undefined;
    // The schema is a plain object now, so a partial update can be validated. Defaults inside it
    // (status, moq, unit) must not be applied to a field the seller did not send: an edit that
    // changed the price would otherwise publish a draft and reset its MOQ to 1.
    const parsed = inventoryUpdateSchema.parse(updateBody);
    const validatedData = Object.fromEntries(
      Object.entries(parsed).filter(([key, value]) => value !== undefined && key in updateBody)
    );

    // The MOQ rule spans two fields, so a payload carrying only one of them is checked against
    // the stored listing rather than skipped.
    if (validatedData.moq !== undefined || validatedData.quantity !== undefined) {
      const moq = Number(validatedData.moq !== undefined ? validatedData.moq : existing.moq || 1);
      const quantity = Number(validatedData.quantity !== undefined ? validatedData.quantity : existing.quantity);
      if (moq > quantity) {
        return res.status(422).json({
          success: false,
          message: 'Minimum order quantity cannot be more than the quantity you are listing.',
          errors: [{ field: 'moq', message: 'Minimum order quantity cannot be more than the quantity you are listing.' }],
        });
      }
    }

    const updated = await inventoryRepository.update(id, validatedData);

    res.status(200).json({
      success: true,
      message: 'Inventory item updated successfully.',
      item: normalizeInventoryMoney(updated),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateInventoryStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = inventoryStatusSchema.parse(req.body);

    const existing = await inventoryRepository.findById(id, { includeSeller: false });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Inventory item not found.',
      });
    }

    if (existing.sellerId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You cannot modify an inventory item belonging to another seller.',
      });
    }

    const updated = await inventoryRepository.updateStatus(id, status);

    // A listing leaving the catalogue is the kind of change the audit log exists for: it was
    // recorded nowhere, so the desk showed an empty log while sellers were moving stock.
    await auditLogRepository
      .create({
        adminUserId: req.user.id,
        action: 'INVENTORY_STATUS_CHANGED',
        entityType: 'INVENTORY_ITEM',
        entityId: id,
        metadata: {
          from: existing.status,
          to: status,
          itemTitle: existing.title || existing.productName,
          actorRole: req.user.role,
          actorEmail: req.user.email,
        },
      })
      .catch(() => null);

    res.status(200).json({
      success: true,
      message: `Inventory status updated to ${status}.`,
      item: normalizeInventoryMoney(updated),
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteInventoryItem(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await inventoryRepository.findById(id, { includeSeller: false });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Inventory item not found.',
      });
    }

    if (existing.sellerId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You cannot delete an inventory item belonging to another seller.',
      });
    }

    // A listing that already has orders cannot be deleted: the orders point at it, and a 500 on a
    // foreign key told the seller nothing. Taking it off the market is a status change.
    const orders = await db.order.count({ where: { inventoryItemId: id } });
    if (orders > 0) {
      return res.status(409).json({
        success: false,
        message: `This listing has ${orders} order${orders === 1 ? '' : 's'}, so it cannot be deleted. Set it to Draft to take it off the marketplace; the order history stays intact.`,
      });
    }

    // The listing's pictures go with it. The rows are read first because the delete sets their
    // inventoryItemId to null, and they are released after it so the listing itself no longer
    // counts as a record still showing the picture.
    const assets = await assetsOfInventoryItem(id);

    await inventoryRepository.delete(id);

    await releaseAssets(assets);

    res.status(200).json({
      success: true,
      message: 'Inventory item deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/inventory/:id/intelligence
 *
 * Seller decision support for one listing: ageing, demand and dead-stock risk computed from
 * real RFQ/order history, plus buyer matches scored from those buyers' own activity. The
 * response always carries the factors behind each score, never a bare number.
 */
export async function getInventoryIntelligence(req, res, next) {
  try {
    const { id } = req.params;
    const item = await inventoryRepository.findById(id, { includeSeller: false });

    if (!item) {
      return res.status(404).json({ success: false, message: 'Inventory item not found.' });
    }

    if (req.user.role !== 'ADMIN' && item.sellerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. This listing belongs to another seller.',
      });
    }

    const [intelligence, matches] = await Promise.all([
      computeInventoryIntelligence(item),
      computeBuyerMatches(item, { limit: Number(req.query.limit) || 8 }),
    ]);

    res.status(200).json({ success: true, itemId: item.id, intelligence, matches });
  } catch (err) {
    next(err);
  }
}
