import { db } from '../config/db.js';
import { priceBreakdownFor } from '../utils/orderPricing.js';
import { taxContextFor, nextInvoiceNumber } from '../services/taxContext.js';

export const offerRepository = {
  /**
   * Offers, filtered and paginated in the database.
   *
   * A party sees the offers on their own RFQs plus the ones they wrote themselves. That filter
   * used to run in the controller after the page was fetched, so the totals counted the page and
   * a user with more than a page of offers lost their own rows from page one.
   */
  async findMany({ rfqId, rfqIds, senderId, visibleToUserId, status, skip = 0, limit = 20 } = {}) {
    const visibility = Array.isArray(rfqIds) && visibleToUserId
      ? { OR: [{ rfqId: { in: rfqIds } }, { senderId: visibleToUserId }] }
      : {};
    const where = {
      ...visibility,
      ...(rfqId ? { rfqId } : {}),
      ...(senderId ? { senderId } : {}),
      ...(status ? { status } : {}),
    };

    const [offers, total] = await Promise.all([
      db.offer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        // The list has to render who made the offer, on what, so the rows carry the
        // relations instead of leaving the client to guess from ids.
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              firstName: true,
              lastName: true,
              email: true,
              company: { select: { id: true, companyName: true, city: true, state: true } },
            },
          },
          rfq: {
            include: {
              inventoryItem: {
                select: {
                  id: true,
                  productName: true,
                  title: true,
                  category: true,
                  unit: true,
                  quantity: true,
                  unitPrice: true,
                  images: true,
                },
              },
              buyer: { select: { id: true, name: true, company: { select: { id: true, companyName: true } } } },
              seller: { select: { id: true, name: true, company: { select: { id: true, companyName: true } } } },
            },
          },
        },
      }),
      db.offer.count({ where }),
    ]);

    return { offers, total };
  },

  async findById(id, { includeRelations = true } = {}) {
    return await db.offer.findUnique({
      where: { id },
      include: includeRelations
        ? {
            sender: {
              select: {
                id: true,
                name: true,
                email: true,
                createdAt: true,
                company: { select: { id: true, companyName: true, city: true, state: true, isVerified: true } },
              },
            },
            rfq: {
              include: {
                inventoryItem: true,
                buyer: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    createdAt: true,
                    company: { select: { id: true, companyName: true, city: true, state: true, isVerified: true } },
                  },
                },
                seller: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    createdAt: true,
                    company: { select: { id: true, companyName: true, city: true, state: true, isVerified: true } },
                  },
                },
              },
            },
          }
        : undefined,
    });
  },

  async create(data) {
    return await db.offer.create({
      data: {
        rfqId: data.rfqId,
        senderId: data.senderId,
        amount: Number(data.amount),
        quantity: Number(data.quantity),
        message: data.message || '',
        status: data.status || 'SUBMITTED',
        actor: data.actor || 'seller',
      },
    });
  },

  async counterOffer(id, { price, quantity, message, actor, senderId, history }) {
    return await db.offer.update({
      where: { id },
      data: {
        amount: Number(price),
        quantity: quantity !== undefined ? Number(quantity) : undefined,
        status: 'COUNTER_OFFER',
        senderId,
        actor,
        history,
      },
    });
  },

  /**
   * Transactional offer acceptance:
   * 1. Updates offer status to ACCEPTED
   * 2. Updates RFQ status to ACCEPTED
   * 3. Creates Order linked to offerId (idempotent / prevents duplicates)
   * 4. Deducts inventory quantity
   * 5. Sends notifications to buyer and seller
   */
  async acceptOfferWithOrderTransaction({ offerId, userId, role, shippingAddress = '' }) {
    return await db.$transaction(async (tx) => {
      const offer = await tx.offer.findUnique({
        where: { id: offerId },
        include: { rfq: { include: { inventoryItem: { select: { category: true, hsnCode: true } } } } },
      });

      if (!offer) {
        const err = new Error('Offer not found.');
        err.statusCode = 404;
        throw err;
      }

      const rfq = offer.rfq;
      const isParty =
        role === 'ADMIN' ||
        (rfq && (rfq.buyerId === userId || rfq.sellerId === userId));

      if (!isParty) {
        const err = new Error('Forbidden. You are not a party to this offer.');
        err.statusCode = 403;
        throw err;
      }

      // The party who wrote the offer cannot also accept it: that let a buyer send a rupee offer
      // and confirm it themselves, at their own price, with stock reserved and the listing sold.
      if (role !== 'ADMIN' && offer.senderId === userId) {
        const err = new Error('You cannot accept your own offer. The other party accepts or rejects it.');
        err.statusCode = 403;
        throw err;
      }

      // A rejected or expired offer is finished. Accepting one now would create an order out of a
      // negotiation that both sides already closed.
      if (!['SUBMITTED', 'COUNTER_OFFER', 'ACCEPTED'].includes(offer.status)) {
        const err = new Error(`This offer is ${offer.status.toLowerCase()} and can no longer be accepted.`);
        err.statusCode = 409;
        throw err;
      }

      // Check for existing order to avoid duplicates
      let existingOrder = await tx.order.findUnique({
        where: { offerId: offer.id },
      });

      if (offer.status === 'ACCEPTED' && existingOrder) {
        return { offer, order: existingOrder, alreadyProcessed: true };
      }

      // Update offer
      const updatedOffer = await tx.offer.update({
        where: { id: offer.id },
        data: { status: 'ACCEPTED' },
      });

      // Update RFQ
      if (rfq) {
        await tx.rfq.update({
          where: { id: rfq.id },
          data: { status: 'ACCEPTED' },
        });
      }

      // Create Order if not already created
      if (!existingOrder) {
        const buyerId = rfq ? rfq.buyerId : userId;
        const sellerId = rfq ? rfq.sellerId : userId;
        const inventoryItemId = rfq ? rfq.inventoryItemId : null;

        // Reserve stock before creating the order: a conditional decrement is atomic, so
        // accepting an offer for more units than exist fails instead of overselling.
        if (inventoryItemId) {
          const reserved = await tx.inventoryItem.updateMany({
            where: { id: inventoryItemId, quantity: { gte: offer.quantity } },
            data: { quantity: { decrement: offer.quantity } },
          });

          if (reserved.count !== 1) {
            const fresh = await tx.inventoryItem.findUnique({
              where: { id: inventoryItemId },
              select: { quantity: true },
            });
            const available = fresh ? fresh.quantity : 0;
            const err = new Error(
              `Cannot accept this offer: only ${available} unit${available === 1 ? '' : 's'} left in stock, offer is for ${offer.quantity}.`
            );
            err.statusCode = 409;
            throw err;
          }

          await tx.inventoryItem.updateMany({
            where: { id: inventoryItemId, quantity: 0 },
            data: { status: 'SOLD' },
          });
        }

        existingOrder = await tx.order.create({
          data: {
            buyerId,
            sellerId,
            inventoryItemId,
            quantity: offer.quantity,
            ...priceBreakdownFor({
              unitPrice: Number(offer.amount),
              quantity: offer.quantity,
              ...(await taxContextFor(tx, {
                buyerId,
                sellerId,
                category: rfq?.inventoryItem?.category || null,
                hsnCode: rfq?.inventoryItem?.hsnCode || null,
              })),
            }),
            status: 'PROCESSING',
            shippingAddress,
            offerId: offer.id,
          },
        });

        // A number the buyer can quote, instead of a truncated database id.
        existingOrder = await tx.order.update({ where: { id: existingOrder.id }, data: { invoiceNumber: await nextInvoiceNumber(tx) } });
        // Notify parties
        if (rfq) {
          await tx.notification.create({
            data: {
              userId: rfq.buyerId,
              type: 'OFFER_ACCEPTED',
              title: 'Deal Accepted!',
              message: `Offer on RFQ #${rfq.id.slice(0, 8)} has been accepted. Order #${existingOrder.id.slice(0, 8)} generated.`,
            },
          });

          await tx.notification.create({
            data: {
              userId: rfq.sellerId,
              type: 'DEAL_ACCEPTED',
              title: 'Deal Confirmed!',
              message: `Deal confirmed for ₹${offer.amount}/unit. Order #${existingOrder.id.slice(0, 8)} ready for processing.`,
            },
          });
        }
      }

      return { offer: updatedOffer, order: existingOrder, alreadyProcessed: false };
    });
  },

  async updateStatus(id, status) {
    return await db.offer.update({
      where: { id },
      data: { status },
    });
  },

  async delete(id) {
    return await db.offer.delete({
      where: { id },
    });
  },
};

export default offerRepository;
