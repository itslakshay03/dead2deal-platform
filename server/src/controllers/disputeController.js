import { orderRepository } from '../repositories/orderRepository.js';
import { disputeRepository } from '../repositories/disputeRepository.js';
import { db } from '../config/db.js';
import auditLogRepository from '../repositories/auditLogRepository.js';
import { refundPayment } from '../services/payments/paymentService.js';

const OUTCOMES = ['REFUND_BUYER', 'RELEASE_TO_SELLER', 'NO_ACTION'];

/**
 * A dispute moves: raised by one party, reviewed by an admin, closed with a recorded resolution.
 * The resolution is what the money path reads, so the two can never disagree.
 */
export async function raiseDispute(req, res, next) {
  try {
    const { orderId, reason, description } = req.body || {};
    if (!orderId) return res.status(400).json({ success: false, message: 'orderId is required.' });
    if (!reason || !String(reason).trim()) {
      return res.status(400).json({ success: false, message: 'A reason is required.' });
    }

    const order = await orderRepository.findById(orderId, { includeRelations: false });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    const isBuyer = order.buyerId === req.user.id;
    const isSeller = order.sellerId === req.user.id;
    if (!isBuyer && !isSeller) {
      return res.status(403).json({ success: false, message: 'Only the buyer and the seller on this order can raise a dispute.' });
    }

    const open = await disputeRepository.findOpenForOrder(orderId);
    if (open.length) {
      return res.status(409).json({ success: false, message: 'This order already has an open dispute.' });
    }

    const dispute = await disputeRepository.create({
      orderId,
      raisedById: req.user.id,
      againstId: isBuyer ? order.sellerId : order.buyerId,
      reason: String(reason).trim().slice(0, 200),
      description: description ? String(description).trim().slice(0, 4000) : null,
    });

    // A dispute freezes money that exists. Raising one used to set ESCROW_SECURED on an order
    // where not a rupee had been paid, which told everyone the platform was holding funds it had
    // never received. With no captured payment the escrow state is left exactly as it was.
    const paid = await db.payment.findFirst({
      where: { orderId, status: { in: ['PAID', 'HELD', 'RELEASED'] } },
      select: { id: true, status: true },
    });
    if (paid) {
      await db.$executeRaw`
        UPDATE "Order" SET "escrowStatus" = 'ESCROW_SECURED', "updatedAt" = (now() AT TIME ZONE 'utc')
        WHERE "id" = ${orderId} AND "escrowStatus" IN ('ESCROW_PENDING', 'ESCROW_SECURED')
      `;
    }

    // Both sides hear about it: a dispute freezes money and delivery, and the party who did not
    // raise it used to find out only by opening the order.
    const otherId = isBuyer ? order.sellerId : order.buyerId;
    await db.notification.create({
      data: {
        userId: otherId,
        type: 'DISPUTE_RAISED',
        title: 'A dispute was raised on an order',
        message: `Order ${order.invoiceNumber || order.id.slice(0, 8)}: ${String(reason).trim().slice(0, 160)}`,
      },
    }).catch(() => null);

    res.status(201).json({ success: true, message: 'Dispute raised.', dispute });
  } catch (err) {
    next(err);
  }
}

export async function listDisputes(req, res, next) {
  try {
    const isAdmin = req.user.role === 'ADMIN';
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);
    const disputes = await disputeRepository.list({
      status: req.query.status || undefined,
      partyId: isAdmin ? undefined : req.user.id,
      orderId: req.query.orderId || undefined,
      limit,
      offset: (page - 1) * limit,
    });
    // A dispute is judged against the order it belongs to, so the list carries the order's state
    // and whether any money was actually captured. An admin used to see only an order id: a
    // dispute on a cancelled, never-paid order looked identical to one holding funds, and a
    // refund could be recorded against money that never existed.
    const orderIds = [...new Set(disputes.map((d) => d.orderId).filter(Boolean))];
    if (orderIds.length) {
      const orders = await db.$queryRawUnsafe(
        `SELECT o."id", o."status", o."escrowStatus", o."totalAmount", o."invoiceNumber",
                (SELECT count(*) FROM "Payment" p
                  WHERE p."orderId" = o."id" AND p."status" IN ('PAID', 'HELD', 'RELEASED')) AS "payments"
         FROM "Order" o WHERE o."id" = ANY($1::text[])`,
        orderIds
      );
      const byId = new Map(orders.map((o) => [o.id, o]));
      for (const d of disputes) {
        const o = byId.get(d.orderId);
        d.order = o
          ? {
              status: o.status,
              escrowStatus: o.escrowStatus,
              totalAmount: o.totalAmount === null ? null : Number(o.totalAmount),
              invoiceNumber: o.invoiceNumber || null,
            }
          : null;
        d.fundsHeld = Boolean(o && Number(o.payments) > 0);
      }
    }

    // The parties' replies belong with the case: an admin opening the list should read both sides,
    // and the party who answered should see their answer still there.
    for (const d of disputes) {
      d.notes = await disputeRepository.listNotes(d.id);
    }

    res.status(200).json({ success: true, disputes, page, limit });
  } catch (err) {
    next(err);
  }
}

export async function getDispute(req, res, next) {
  try {
    const dispute = await disputeRepository.findById(req.params.id);
    if (!dispute) return res.status(404).json({ success: false, message: 'Dispute not found.' });
    const isParty = dispute.raisedById === req.user.id || dispute.againstId === req.user.id;
    if (!isParty && req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Forbidden.' });
    }
    dispute.notes = await disputeRepository.listNotes(dispute.id);
    res.status(200).json({ success: true, dispute });
  } catch (err) {
    next(err);
  }
}

export async function reviewDispute(req, res, next) {
  try {
    const dispute = await disputeRepository.markUnderReview(req.params.id);
    if (!dispute) return res.status(404).json({ success: false, message: 'Dispute not found.' });
    res.status(200).json({ success: true, message: 'Dispute marked under review.', dispute });
  } catch (err) {
    next(err);
  }
}

export async function resolveDispute(req, res, next) {
  try {
    const { outcome, resolution } = req.body || {};
    if (!OUTCOMES.includes(outcome)) {
      return res.status(400).json({ success: false, message: `outcome must be one of ${OUTCOMES.join(', ')}.` });
    }
    if (!resolution || !String(resolution).trim()) {
      return res.status(400).json({ success: false, message: 'A resolution note is required: it is the record of what was decided.' });
    }

    const existing = await disputeRepository.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Dispute not found.' });
    if (existing.status === 'RESOLVED') {
      return res.status(409).json({ success: false, message: 'This dispute is already resolved.' });
    }

    // A release needs money the platform actually holds: on an unpaid order it would leave the
    // platform in PAYOUT_PENDING owing a seller out of funds it never received.
    if (outcome === 'RELEASE_TO_SELLER') {
      const captured = await db.payment.findFirst({
        where: { orderId: existing.orderId, status: { in: ['PAID', 'HELD'] } },
        select: { id: true },
      });
      if (!captured) {
        return res.status(409).json({
          success: false,
          message: 'No captured payment exists on this order, so there is nothing to release to the seller. Record the payment first, or resolve the dispute without a release.',
        });
      }
    }

    let refundResult = null;

    const dispute = await disputeRepository.resolve({
      id: req.params.id,
      status: 'RESOLVED',
      resolution: String(resolution).trim().slice(0, 4000),
      outcome,
      resolvedById: req.user.id,
    });

    // The money path follows the resolution, in the same place the resolution is written.
    if (outcome === 'RELEASE_TO_SELLER') {
      await db.$executeRaw`
        UPDATE "Order" SET "escrowStatus" = 'PAYOUT_PENDING', "updatedAt" = (now() AT TIME ZONE 'utc')
        WHERE "id" = ${existing.orderId}
      `;
    } else if (outcome === 'REFUND_BUYER') {
      // "Refund the buyer" used to move nothing: the payment stayed HELD and the desk had no way
      // to send the money back, so the record said resolved while the buyer's money sat there.
      // The refund now goes through the same payment path as an admin refund (the gateway in test
      // mode), and the order closes when nothing has been dispatched yet.
      const payment = await db.payment.findFirst({
        where: { orderId: existing.orderId, status: { in: ['PAID', 'HELD'] } },
        orderBy: { createdAt: 'desc' },
      });
      if (!payment) {
        refundResult = { refunded: false, reason: 'No captured payment on this order, so there was nothing to refund.' };
      } else {
        try {
          await refundPayment({ paymentId: payment.id, reason: `Dispute resolved: ${String(resolution).trim().slice(0, 200)}`, actorRole: 'ADMIN' });
          refundResult = { refunded: true, amount: Number(payment.amount), paymentId: payment.id };
          const order = await db.order.findUnique({ where: { id: existing.orderId }, select: { status: true } });
          if (order && order.status === 'PROCESSING') {
            await db.$executeRaw`
              UPDATE "Order" SET "status" = 'CANCELLED', "escrowStatus" = 'ESCROW_PENDING', "updatedAt" = (now() AT TIME ZONE 'utc')
              WHERE "id" = ${existing.orderId}
            `;
          }
        } catch (err) {
          refundResult = { refunded: false, reason: err?.message || 'The refund could not be processed.' };
          await db.$executeRaw`
            UPDATE "Order" SET "escrowStatus" = 'ESCROW_PENDING', "updatedAt" = (now() AT TIME ZONE 'utc')
            WHERE "id" = ${existing.orderId}
          `;
        }
      }
    }

    const resolvedOrder = await db.order.findUnique({ where: { id: existing.orderId }, select: { buyerId: true, sellerId: true, invoiceNumber: true } });
    if (resolvedOrder) {
      for (const userId of [resolvedOrder.buyerId, resolvedOrder.sellerId]) {
        await db.notification.create({
          data: {
            userId,
            type: 'DISPUTE_RESOLVED',
            title: 'A dispute on your order was resolved',
            message: `Order ${resolvedOrder.invoiceNumber || existing.orderId.slice(0, 8)}: ${outcome.replaceAll('_', ' ').toLowerCase()}. ${String(resolution).trim().slice(0, 160)}`,
          },
        }).catch(() => null);
      }
    }

    // An admin intervention is audited. Closing a dispute moves money (refund or release),
    // so it belongs in the same trail as a suspension or an inventory moderation.
    await auditLogRepository.create({
      adminUserId: req.user.id,
      action: 'DISPUTE_RESOLVED',
      entityType: 'ORDER',
      entityId: existing.orderId,
      metadata: {
        disputeId: existing.id,
        outcome,
        previousStatus: existing.status,
        resolution: String(resolution).trim().slice(0, 500),
        refund: refundResult,
      },
    });

    res.status(200).json({
      success: true,
      message: refundResult?.refunded
        ? 'Dispute resolved and the payment refunded.'
        : 'Dispute resolved.',
      dispute,
      ...(refundResult ? { refund: refundResult } : {}),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /disputes/:id/notes - an admin's note on a dispute.
 *
 * Stored, not kept in the browser: it survives a refresh and the next admin to open the case sees
 * it. Only admins write these, and only on a dispute that exists.
 */
export async function addDisputeNote(req, res, next) {
  try {
    const body = String(req.body?.body || '').trim();
    if (!body) {
      return res.status(422).json({ success: false, message: 'A note cannot be empty.' });
    }
    if (body.length > 2000) {
      return res.status(422).json({ success: false, message: 'A note must be 2000 characters or fewer.' });
    }
    if (/<\s*\/?\s*[a-zA-Z][^>]*>/.test(body)) {
      return res.status(422).json({ success: false, message: 'A note cannot contain HTML.' });
    }

    const dispute = await disputeRepository.findById(req.params.id);
    if (!dispute) return res.status(404).json({ success: false, message: 'Dispute not found.' });

    // The party a dispute is raised against has to be able to answer it. Before this, only an
    // admin could write on the case, so the seller's side was never heard.
    const isParty = dispute.raisedById === req.user.id || dispute.againstId === req.user.id;
    if (!isParty && req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Only the parties on this dispute or an admin can respond.' });
    }

    const note = await disputeRepository.addNote({
      disputeId: dispute.id,
      authorId: req.user.id,
      body,
    });
    const notes = await disputeRepository.listNotes(dispute.id);
    res.status(201).json({ success: true, note, notes });
  } catch (err) {
    next(err);
  }
}
