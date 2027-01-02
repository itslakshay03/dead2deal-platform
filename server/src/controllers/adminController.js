import { db } from '../config/db.js';
import { stateFromGstin } from '../utils/gstStates.js';
import userRepository from '../repositories/userRepository.js';
import inventoryRepository from '../repositories/inventoryRepository.js';
import { assetsOfUploader, releaseAssets } from '../services/assetCleanupService.js';
import rfqRepository from '../repositories/rfqRepository.js';
import offerRepository from '../repositories/offerRepository.js';
import orderRepository from '../repositories/orderRepository.js';
import notificationRepository from '../repositories/notificationRepository.js';
import auditLogRepository from '../repositories/auditLogRepository.js';
import { LISTING_CATEGORIES } from '../constants/categories.js';
import { orderStatusSchema } from '../validators/marketplaceValidators.js';
import { getGoodsGstRates, getGoodsGstRateSource, setGoodsGstRates } from '../services/platformSettings.js';
import { payoutSummary, withoutPayoutDetails } from '../utils/payoutSummary.js';

function sanitizeUser(user) {
  if (!user) return null;
  const { password, passwordHash, ...safe } = user;
  return safe;
}

/**
 * The settlement account behind a seller's order, masked.
 *
 * The desk pays the seller for a delivered order, so the account it pays into belongs next to the
 * payout figure. It is masked here, in the API, and not only in the page: the full number never
 * leaves the database for anyone but the seller who owns it.
 */
async function payoutForSeller(sellerId) {
  if (!sellerId) return payoutSummary(null);
  const seller = await db.user.findUnique({ where: { id: sellerId }, select: { companyId: true } });
  if (!seller?.companyId) return payoutSummary(null);
  const company = await db.company.findUnique({ where: { id: seller.companyId } });
  return payoutSummary(company);
}

/** An admin view of a user: the company loses its settlement account, the masked copy replaces it. */
function adminUser(user) {
  if (!user) return null;
  return {
    ...user,
    company: withoutPayoutDetails(user.company),
    payout: payoutSummary(user.company),
  };
}

// Why a refund happened lives on the payment event, not on the payment row. The order desk
// shows it beside the refunded status so the record explains itself.
async function latestRefundReason(paymentId) {
  const event = await db.paymentEvent.findFirst({
    where: { paymentId, type: 'PAYMENT_REFUNDED' },
    orderBy: { createdAt: 'desc' },
    select: { detail: true },
  });
  const reason = event?.detail?.reason;
  return typeof reason === 'string' && reason.trim() ? reason.trim() : null;
}

function parsePagination(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

export const adminController = {

  // ── Platform analytics ───────────────────────────────────────────
  // Every number here is a count or a sum over rows that exist. Nothing is estimated, and a
  // figure the database cannot answer is returned as null rather than a plausible guess.
  async getAnalytics(req, res, next) {
    try {
      const [usersByRole, listingsByStatus, ordersByStatus, paymentsByStatus, disputesByStatus] = await Promise.all([
        db.$queryRaw`SELECT "role"::text AS "key", COUNT(*)::int AS "count" FROM "User" GROUP BY 1`,
        db.$queryRaw`SELECT "status"::text AS "key", COUNT(*)::int AS "count" FROM "InventoryItem" GROUP BY 1`,
        db.$queryRaw`SELECT "status"::text AS "key", COUNT(*)::int AS "count" FROM "Order" GROUP BY 1`,
        db.$queryRaw`SELECT "status"::text AS "key", COUNT(*)::int AS "count" FROM "Payment" GROUP BY 1`,
        db.$queryRaw`SELECT "status" AS "key", COUNT(*)::int AS "count" FROM "Dispute" GROUP BY 1`,
      ]);

      const [orderValue, orderValuePlaced, releasedValue, reviewRow, rfqRow, offerRow, topCategories, newUsers7d] = await Promise.all([
        // Two figures, each with its own definition on screen: every order the book holds, and
        // the value of the ones that were not cancelled. Reporting only the second under a label
        // that says "every order placed" made the tile disagree with the status breakdown beside
        // it, which counts every row.
        db.$queryRaw`SELECT COALESCE(SUM("totalAmount"), 0)::float AS "value", COUNT(*)::int AS "count" FROM "Order"`,
        db.$queryRaw`SELECT COALESCE(SUM("totalAmount"), 0)::float AS "value" FROM "Order" WHERE "status" <> 'CANCELLED'`,
        db.$queryRaw`SELECT COALESCE(SUM("amount"), 0)::float AS "value" FROM "Payment" WHERE "status" = 'RELEASED'`,
        db.$queryRaw`SELECT COUNT(*)::int AS "count", AVG("rating")::float AS "average" FROM "Review"`,
        db.$queryRaw`SELECT COUNT(*)::int AS "count" FROM "RFQ"`,
        db.$queryRaw`SELECT COUNT(*)::int AS "count" FROM "Offer"`,
        db.$queryRaw`
          SELECT "category", COUNT(*)::int AS "count"
          FROM "InventoryItem" WHERE "status" = 'ACTIVE'
          GROUP BY 1 ORDER BY 2 DESC LIMIT 5`,
        db.$queryRaw`SELECT COUNT(*)::int AS "count" FROM "User" WHERE "createdAt" >= (now() AT TIME ZONE 'utc') - interval '7 days'`,
      ]).catch(() => [[], [], [], [], [], [], [], []]);

      const asMap = (rows) => Object.fromEntries((rows || []).map((r) => [r.key, r.count]));

      res.status(200).json({
        success: true,
        generatedAt: new Date().toISOString(),
        users: { byRole: asMap(usersByRole), newLast7Days: newUsers7d?.[0]?.count ?? null },
        listings: { byStatus: asMap(listingsByStatus), topCategories: (topCategories || []).map((r) => ({ category: r.category, count: r.count })) },
        orders: {
          byStatus: asMap(ordersByStatus),
          // Every order placed, cancelled included: this is the number the breakdown adds up to.
          count: orderValue?.[0]?.count ?? null,
          totalValue: orderValue?.[0]?.value ?? null,
          // The same book without the orders that were cancelled, which were never revenue.
          placedValue: orderValuePlaced?.[0]?.value ?? null,
          cancelledCount: asMap(ordersByStatus).CANCELLED ?? 0,
        },
        payments: { byStatus: asMap(paymentsByStatus), releasedValue: releasedValue?.[0]?.value ?? null },
        disputes: { byStatus: asMap(disputesByStatus) },
        reviews: { count: reviewRow?.[0]?.count ?? null, average: reviewRow?.[0]?.average ? Math.round(reviewRow[0].average * 10) / 10 : null },
        rfqs: rfqRow?.[0]?.count ?? null,
        offers: offerRow?.[0]?.count ?? null,
      });
    } catch (err) {
      next(err);
    }
  },

  // ── Platform settings ────────────────────────────────────────────
  // The client's own numbers (commission, payout hold, GSTIN) live in configuration, not in a
  // database table, because they are not ours to invent. This reports what is set, what is
  // missing, and which mode the payment gateway is in.
  async getSettings(req, res, next) {
    try {
      const { paymentsConfig, platformConfig, missingGatewayConfig, missingPolicyConfig } = await import('../config/payments.js');
      // The client's per-category rate on the goods themselves. Nothing is seeded: an empty map
      // means no order can compute goods GST yet, and the invoice stays a proforma.
      res.status(200).json({
        success: true,
        payments: {
          provider: paymentsConfig.provider,
          mode: paymentsConfig.mode,
          currency: paymentsConfig.currency,
          gatewayConfigured: missingGatewayConfig().length === 0,
          missingGateway: missingGatewayConfig(),
          note: paymentsConfig.mode === 'test'
            ? 'Test mode: no real money moves. Live payments need the client\'s own Razorpay KYC, PAN and bank account, and live keys.'
            : 'Live mode: payments move real money.',
        },
        policy: {
          commissionPercent: platformConfig.commissionPercent,
          payoutHoldDays: platformConfig.payoutHoldDays,
          gstin: platformConfig.gstin,
          legalName: platformConfig.legalName,
          gstRatePercent: platformConfig.gstRatePercent,
          gstRatePercentSource: platformConfig.gstRatePercentSource,
          missingPolicy: missingPolicyConfig(),
        },
        goodsGstRates: await getGoodsGstRates(),
        goodsGstRatesSource: await getGoodsGstRateSource(),
        categories: LISTING_CATEGORIES,
        environment: process.env.NODE_ENV || 'development',
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Save the client's per-category GST rate on goods. Admin-supplied policy data, so it is
   * written only through this endpoint and read by the order path.
   */
  async updateGoodsGstRates(req, res, next) {
    try {
      const rates = req.body?.rates && typeof req.body.rates === 'object' ? req.body.rates : {};

      // Only the platform's own categories can carry a rate. An unknown key used to be accepted,
      // and because a save replaced the whole map, one request carrying a single misspelt category
      // deleted all thirteen real rates - after which every new order refused to price with
      // "the GST rate for <category> is not configured".
      const unknown = Object.keys(rates).filter((category) => !LISTING_CATEGORIES.includes(category));
      if (unknown.length) {
        return res.status(400).json({
          success: false,
          message: `These are not categories the platform prices: ${unknown.join(', ')}. Use one of: ${LISTING_CATEGORIES.join(', ')}.`,
          unknownCategories: unknown,
          categories: LISTING_CATEGORIES,
        });
      }

      // A rate outside the statutory band is a typo, and the store would drop it silently while
      // the desk was told "saved". Say so instead, and change nothing.
      const outOfRange = Object.entries(rates)
        .filter(([, value]) => {
          const rate = Number(value);
          return !Number.isFinite(rate) || rate < 0 || rate > 28;
        })
        .map(([category]) => category);
      if (outOfRange.length) {
        return res.status(400).json({
          success: false,
          message: `These rates are not between 0 and 28: ${outOfRange.join(', ')}. Nothing was saved.`,
          invalidCategories: outOfRange,
        });
      }

      // Additive, not a replacement: the screen that saves one category must not erase the others.
      const current = await getGoodsGstRates();
      const merged = { ...current };
      for (const [category, value] of Object.entries(rates)) merged[category] = Number(value);

      // A save that turns every category to 0% wipes the rates an invoice is priced with, and the
      // screen that sends it shows the numbers in a form: one bad edit there is a whole catalogue
      // billed at no tax. It has to be asked for explicitly.
      const values = Object.values(merged).map(Number).filter((n) => Number.isFinite(n));
      const allZero = values.length > 0 && values.every((n) => n === 0);
      if (allZero && req.body?.confirmZeroAll !== true) {
        const hadRates = Object.values(current).some((n) => Number(n) > 0);
        if (hadRates) {
          return res.status(409).json({
            success: false,
            message: 'Every category is set to 0% in this save. That would bill goods with no GST on every new order. Send confirmZeroAll: true if that is really what the client wants.',
            needsConfirmation: true,
          });
        }
      }

      // A rate saved from this screen is the client's number, so the placeholder notice goes away.
      const saved = await setGoodsGstRates(merged, undefined, 'client');
      await auditLogRepository.create({
        adminUserId: req.user.id,
        action: 'GOODS_GST_RATES_UPDATED',
        entityType: 'PlatformSetting',
        entityId: 'goods_gst_rates',
        metadata: { rates: saved, confirmZeroAll: req.body?.confirmZeroAll === true },
      }).catch((err) => console.warn('Could not write the GST rate audit row:', err?.message));
      res.status(200).json({ success: true, message: 'Goods GST rates saved.', goodsGstRates: saved });
    } catch (err) {
      next(err);
    }
  },

  // ── GSTIN verification queue (Phase 5) ─────────────────────────────
  async getVerificationQueue(req, res, next) {
    try {
      const status = (req.query.status || 'PENDING').toUpperCase();
      const where = ['UNVERIFIED', 'PENDING', 'VERIFIED', 'MISMATCH', 'REJECTED'].includes(status)
        ? { gstinStatus: status }
        : {};
      const companies = await db.company.findMany({
        where,
        orderBy: { gstinCheckedAt: 'desc' },
        take: 100,
        include: { members: { select: { id: true, email: true, name: true, role: true } } },
      });
      res.status(200).json({ success: true, count: companies.length, companies });
    } catch (err) {
      next(err);
    }
  },

  async reviewVerification(req, res, next) {
    try {
      const { decision, note } = req.body || {};
      const { reviewGstin } = await import('../services/gstinVerification.js');
      const company = await reviewGstin({
        companyId: req.params.id,
        decision,
        note,
        adminId: req.user.id,
      });
      res.status(200).json({ success: true, company });
    } catch (err) {
      if (err.statusCode) return res.status(err.statusCode).json({ success: false, message: err.message });
      next(err);
    }
  },

  // ── 1. Dashboard ──────────────────────────────────────────────────
  async getDashboard(req, res, next) {
    try {
      const [
        totalUsers,
        totalBuyers,
        totalSellers,
        activeSellers,
        activeInventory,
        totalRFQs,
        totalOffers,
        totalOrders,
      ] = await Promise.all([
        db.user.count(),
        db.user.count({ where: { role: 'BUYER' } }),
        db.user.count({ where: { role: 'SELLER' } }),
        db.user.count({ where: { role: 'SELLER', status: 'ACTIVE' } }),
        db.inventoryItem.count({ where: { status: 'ACTIVE' } }),
        db.rfq.count(),
        db.offer.count(),
        db.order.count(),
      ]);

      // Order statuses and transaction value, counted by the database over the whole book.
      // This used to read the first 200 orders and count them in memory, so on a book of more
      // than 200 the tiles quietly described a sample. Delivered is its own figure: a parcel that
      // arrived is not a completed order until the buyer confirms it, and the analytics page
      // counts it that way, so the two screens agreed on nothing.
      let activeOrders = 0;
      let completedOrders = 0;
      let deliveredOrders = 0;
      let cancelledOrders = 0;
      let transactionValue = 0;
      try {
        const byStatus = await db.order.groupBy({ by: ['status'], _count: { _all: true } });
        for (const row of byStatus) {
          const n = row._count?._all || 0;
          if (row.status === 'PROCESSING' || row.status === 'IN_TRANSIT') activeOrders += n;
          else if (row.status === 'COMPLETED') completedOrders += n;
          else if (row.status === 'DELIVERED') deliveredOrders += n;
          else if (row.status === 'CANCELLED') cancelledOrders += n;
        }
        const placed = await db.order.aggregate({
          where: { status: { not: 'CANCELLED' } },
          _sum: { totalAmount: true },
        });
        // A cancelled order was never revenue: it is not part of the headline order value.
        transactionValue = Number(placed._sum?.totalAmount || 0);
      } catch {
        activeOrders = 0;
      }

      // Open RFQs & Active Negotiations
      let openRFQs = 0;
      try {
        const rfqs = await db.rfq.findMany({ take: 100 });
        openRFQs = rfqs.filter((r) => ['SUBMITTED', 'UNDER_REVIEW', 'NEGOTIATING'].includes(r.status)).length;
      } catch {
        openRFQs = 0;
      }

      let activeNegotiations = 0;
      try {
        const offers = await db.offer.findMany({ take: 100 });
        activeNegotiations = offers.filter((o) => ['SUBMITTED', 'COUNTER_OFFER'].includes(o.status)).length;
      } catch {
        activeNegotiations = 0;
      }

      // Recent data
      const [recentUsersRaw, recentRFQs, recentOrders, recentAuditLogs] = await Promise.all([
        db.user.findMany({ skip: 0, take: 5, include: { company: true } }).catch(() => []),
        db.rfq.findMany({ skip: 0, take: 5 }).catch(() => []),
        db.order.findMany({ skip: 0, take: 5 }).catch(() => []),
        auditLogRepository.findMany({ skip: 0, limit: 5 }).then((r) => r.items).catch(() => []),
      ]);

      const recentUsers = (recentUsersRaw || []).map(sanitizeUser);

      return res.status(200).json({
        success: true,
        metrics: {
          totalUsers,
          totalBuyers,
          totalSellers,
          activeSellers,
          activeInventory,
          totalRFQs,
          openRFQs,
          totalOffers,
          activeNegotiations,
          totalOrders,
          activeOrders,
          completedOrders,
          deliveredOrders,
          cancelledOrders,
          transactionValue: Math.round(transactionValue * 100) / 100,
        },
        recentUsers,
        recentRFQs: recentRFQs || [],
        recentOrders: recentOrders || [],
        recentAuditLogs: recentAuditLogs || [],
      });
    } catch (err) {
      next(err);
    }
  },

  // ── 2. Users Management ───────────────────────────────────────────
  async getUsers(req, res, next) {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const { role, status, search } = req.query;

      const { items, total } = await userRepository.findUsersAdmin({
        role: role || undefined,
        status: status || undefined,
        search: search || undefined,
        skip,
        limit,
      });

      // Whether an account carries trade decides whether it may be deleted at all (the API
      // refuses when it does), so the desk is told before it offers the button.
      const ids = items.map((u) => u.id);
      const [buyerOrders, sellerOrders, offersSent] = await Promise.all([
        db.order.groupBy({ by: ['buyerId'], where: { buyerId: { in: ids } }, _count: { _all: true } }).catch(() => []),
        db.order.groupBy({ by: ['sellerId'], where: { sellerId: { in: ids } }, _count: { _all: true } }).catch(() => []),
        db.offer.groupBy({ by: ['senderId'], where: { senderId: { in: ids } }, _count: { _all: true } }).catch(() => []),
      ]);
      const countFor = (rows, key) => new Map(rows.map((r) => [r[key], r._count._all]));
      const asBuyer = countFor(buyerOrders, 'buyerId');
      const asSeller = countFor(sellerOrders, 'sellerId');
      const sent = countFor(offersSent, 'senderId');
      const withTrade = items.map((u) => ({
        ...u,
        tradeRecords: (asBuyer.get(u.id) || 0) + (asSeller.get(u.id) || 0) + (sent.get(u.id) || 0),
      }));

      return res.status(200).json({
        success: true,
        items: withTrade,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      });
    } catch (err) {
      next(err);
    }
  },

  async getUser(req, res, next) {
    try {
      const { id } = req.params;
      const user = await userRepository.findUserByIdAdmin(id);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }
      return res.status(200).json({ success: true, user: adminUser(user) });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Delete an account outright, for cleaning up test accounts.
   *
   * Refused when the account carries trade: orders, offers or disputes are financial records and
   * deleting the user would orphan them. Suspending is the answer there.
   */
  async deleteUser(req, res, next) {
    try {
      const { id } = req.params;
      if (id === req.user.id) {
        return res.status(400).json({ success: false, message: 'You cannot delete the account you are signed in with.' });
      }
      const user = await db.user.findUnique({ where: { id }, select: { id: true, email: true, role: true } });
      if (!user) return res.status(404).json({ success: false, message: 'User not found' });

      const [orders, offers, disputes] = await Promise.all([
        db.order.count({ where: { OR: [{ buyerId: id }, { sellerId: id }] } }),
        db.offer.count({ where: { senderId: id } }),
        db.dispute.count({ where: { OR: [{ raisedById: id }, { againstId: id }] } }),
      ]);
      if (orders + offers + disputes > 0) {
        return res.status(409).json({
          success: false,
          message: `This account has ${orders} order(s), ${offers} offer(s) and ${disputes} dispute(s). Those are financial records, so the account can be suspended but not deleted.`,
        });
      }

      // The account's pictures leave with it. The list is read before the transaction because the
      // asset rows cascade away with the user, and released after it commits so a refused delete
      // destroys nothing.
      const assets = await assetsOfUploader(id);

      await db.$transaction(async (tx) => {
        await tx.notification.deleteMany({ where: { userId: id } }).catch(() => null);
        await tx.rfq.deleteMany({ where: { OR: [{ buyerId: id }, { sellerId: id }] } }).catch(() => null);
        await tx.inventoryItem.deleteMany({ where: { sellerId: id } }).catch(() => null);
        await tx.wishlistItem?.deleteMany?.({ where: { userId: id } }).catch(() => null);
        await tx.user.delete({ where: { id } });
      });

      await releaseAssets(assets);

      await auditLogRepository.create({
        adminUserId: req.user.id,
        action: 'USER_DELETED',
        entityType: 'USER',
        entityId: id,
        metadata: { email: user.email, role: user.role },
      }).catch(() => null);

      res.status(200).json({ success: true, message: 'Account deleted.' });
    } catch (err) {
      next(err);
    }
  },

  async updateUserStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!status || !['ACTIVE', 'SUSPENDED'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Status must be ACTIVE or SUSPENDED',
        });
      }

      const existing = await userRepository.findById(id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      // An administrator locking themselves out is unrecoverable: with one admin account there is
      // nobody left who can sign in and reactivate it. Delete refuses this; so does suspend.
      if (id === req.user.id && status === 'SUSPENDED') {
        return res.status(409).json({
          success: false,
          message: 'You cannot suspend your own account. Ask another administrator to do it.',
        });
      }

      const updated = await userRepository.updateStatus(id, status);

      // Record audit log
      const action = status === 'SUSPENDED' ? 'USER_SUSPENDED' : 'USER_REACTIVATED';
      await auditLogRepository.create({
        adminUserId: req.user.id,
        action,
        entityType: 'USER',
        entityId: id,
        metadata: {
          previousStatus: existing.status,
          newStatus: status,
          targetUserEmail: existing.email,
        },
      });

      return res.status(200).json({
        success: true,
        message: `User status updated to ${status}`,
        user: updated,
      });
    } catch (err) {
      next(err);
    }
  },

  // ── 3. Buyer Management ───────────────────────────────────────────
  async getBuyers(req, res, next) {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const { search, status } = req.query;

      const { items, total } = await userRepository.findUsersAdmin({
        role: 'BUYER',
        status: status || undefined,
        search: search || undefined,
        skip,
        limit,
      });

      // Enhance items with activity counts
      const enriched = await Promise.all(
        items.map(async (buyer) => {
          const [rfqCount, orderCount] = await Promise.all([
            db.rfq.count({ where: { buyerId: buyer.id } }).catch(() => 0),
            db.order.count({ where: { buyerId: buyer.id } }).catch(() => 0),
          ]);
          return {
            ...buyer,
            rfqCount,
            orderCount,
          };
        })
      );

      return res.status(200).json({
        success: true,
        items: enriched,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      });
    } catch (err) {
      next(err);
    }
  },

  // ── 4. Seller Management ──────────────────────────────────────────
  async getSellers(req, res, next) {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const { search, status } = req.query;

      const { items, total } = await userRepository.findUsersAdmin({
        role: 'SELLER',
        status: status || undefined,
        search: search || undefined,
        skip,
        limit,
      });

      // Enrich with inventory & activity metrics
      const enriched = await Promise.all(
        items.map(async (seller) => {
          const [inventoryCount, rfqCount, orderCount] = await Promise.all([
            db.inventoryItem.count({ where: { sellerId: seller.id } }).catch(() => 0),
            db.rfq.count({ where: { sellerId: seller.id } }).catch(() => 0),
            db.order.count({ where: { sellerId: seller.id } }).catch(() => 0),
          ]);
          // A GSTIN's state code and the company's typed state decide which tax an invoice carries.
          // When they disagree the GSTIN is used, but the disagreement is a data problem for the
          // desk to fix, not something to resolve silently.
          const gstinState = stateFromGstin(seller.company?.gstin);
          const typedState = seller.company?.state ? String(seller.company.state).trim() : null;
          const gstinStateMismatch = gstinState && (!typedState || gstinState.toLowerCase() !== typedState.toLowerCase())
            ? { gstin: seller.company?.gstin || null, gstinState, companyState: typedState }
            : null;
          return {
            ...adminUser(seller),
            inventoryCount,
            rfqCount,
            orderCount,
            gstinStateMismatch,
          };
        })
      );

      return res.status(200).json({
        success: true,
        items: enriched,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      });
    } catch (err) {
      next(err);
    }
  },

  async getSeller(req, res, next) {
    try {
      const { id } = req.params;
      const seller = await userRepository.findUserByIdAdmin(id);
      if (!seller || seller.role !== 'SELLER') {
        return res.status(404).json({ success: false, message: 'Seller not found' });
      }
      return res.status(200).json({ success: true, seller: adminUser(seller) });
    } catch (err) {
      next(err);
    }
  },

  async updateSellerStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!status || !['ACTIVE', 'SUSPENDED'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Status must be ACTIVE or SUSPENDED',
        });
      }

      const existing = await userRepository.findById(id);
      if (!existing || existing.role !== 'SELLER') {
        return res.status(404).json({ success: false, message: 'Seller not found' });
      }

      const updated = await userRepository.updateStatus(id, status);

      const action = status === 'SUSPENDED' ? 'SELLER_SUSPENDED' : 'SELLER_REACTIVATED';
      await auditLogRepository.create({
        adminUserId: req.user.id,
        action,
        entityType: 'SELLER',
        entityId: id,
        metadata: {
          previousStatus: existing.status,
          newStatus: status,
          sellerEmail: existing.email,
        },
      });

      return res.status(200).json({
        success: true,
        message: `Seller status updated to ${status}`,
        seller: updated,
      });
    } catch (err) {
      next(err);
    }
  },

  // ── 5. Inventory Moderation ───────────────────────────────────────
  async getInventory(req, res, next) {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const { search, category, condition, status, sellerId } = req.query;

      const { items, total } = await inventoryRepository.findSellerInventory({
        sellerId: sellerId || undefined,
        status: status || undefined,
        category: category || undefined,
        condition: condition || undefined,
        search: search || undefined,
        skip,
        limit,
      });

      // How many listings carry an HSN code at all. The invoice can only print what the seller
      // gave us, so the desk says the size of the gap instead of leaving it to be discovered on
      // a buyer's invoice.
      const [listings, withoutHsn] = await Promise.all([
        db.inventoryItem.count(),
        db.inventoryItem.count({ where: { OR: [{ hsnCode: null }, { hsnCode: '' }] } }),
      ]);

      return res.status(200).json({
        success: true,
        items,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
        hsn: { total: listings, withoutHsn },
      });
    } catch (err) {
      next(err);
    }
  },

  async getInventoryItem(req, res, next) {
    try {
      const { id } = req.params;
      const item = await inventoryRepository.findById(id, { includeSeller: true });
      if (!item) {
        return res.status(404).json({ success: false, message: 'Inventory item not found' });
      }
      if (item.seller) {
        item.seller = sanitizeUser(item.seller);
      }
      return res.status(200).json({ success: true, item });
    } catch (err) {
      next(err);
    }
  },

  async updateInventoryStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const validStatuses = ['ACTIVE', 'DRAFT', 'AT_RISK', 'SOLD'];
      if (!status || !validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Status must be one of: ${validStatuses.join(', ')}`,
        });
      }

      const existing = await inventoryRepository.findById(id, { includeSeller: false });
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Inventory item not found' });
      }

      const updated = await inventoryRepository.updateStatus(id, status);

      // The seller path writes INVENTORY_STATUS_CHANGED for the same event. Two names for one
      // class of change split the trail when the desk filters by action.
      const action = 'INVENTORY_STATUS_CHANGED';

      await auditLogRepository.create({
        adminUserId: req.user.id,
        action,
        entityType: 'INVENTORY_ITEM',
        entityId: id,
        metadata: {
          previousStatus: existing.status,
          newStatus: status,
          title: existing.title || existing.productName,
          sellerId: existing.sellerId,
        },
      });

      return res.status(200).json({
        success: true,
        message: `Inventory status updated to ${status}`,
        item: updated,
      });
    } catch (err) {
      next(err);
    }
  },

  // ── 6. RFQ Operations ─────────────────────────────────────────────
  async getRFQs(req, res, next) {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const { buyerId, sellerId, status, search } = req.query;

      const { rfqs, total } = await rfqRepository.findMany({
        buyerId: buyerId || undefined,
        sellerId: sellerId || undefined,
        status: status || undefined,
        skip,
        limit,
      });

      return res.status(200).json({
        success: true,
        items: rfqs,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      });
    } catch (err) {
      next(err);
    }
  },

  async getRFQ(req, res, next) {
    try {
      const { id } = req.params;
      const rfq = await rfqRepository.findById(id, { includeRelations: true });
      if (!rfq) {
        return res.status(404).json({ success: false, message: 'RFQ not found' });
      }

      if (rfq.buyer) rfq.buyer = sanitizeUser(rfq.buyer);
      if (rfq.seller) rfq.seller = sanitizeUser(rfq.seller);

      return res.status(200).json({ success: true, rfq });
    } catch (err) {
      next(err);
    }
  },

  // ── 7. Offer Operations ───────────────────────────────────────────
  async getOffers(req, res, next) {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const { rfqId, senderId, status } = req.query;

      const { offers, total } = await offerRepository.findMany({
        rfqId: rfqId || undefined,
        senderId: senderId || undefined,
        status: status || undefined,
        skip,
        limit,
      });

      return res.status(200).json({
        success: true,
        items: offers,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      });
    } catch (err) {
      next(err);
    }
  },

  async getOffer(req, res, next) {
    try {
      const { id } = req.params;
      const offer = await offerRepository.findById(id, { includeRelations: true });
      if (!offer) {
        return res.status(404).json({ success: false, message: 'Offer not found' });
      }
      if (offer.sender) offer.sender = sanitizeUser(offer.sender);
      return res.status(200).json({ success: true, offer });
    } catch (err) {
      next(err);
    }
  },

  // ── 8. Order Operations ───────────────────────────────────────────
  async getOrders(req, res, next) {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const { buyerId, sellerId, status } = req.query;

      const { orders, total } = await orderRepository.findMany({
        buyerId: buyerId || undefined,
        sellerId: sellerId || undefined,
        status: status || undefined,
        skip,
        limit,
      });

      return res.status(200).json({
        success: true,
        items: orders,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      });
    } catch (err) {
      next(err);
    }
  },

  async getOrder(req, res, next) {
    try {
      const { id } = req.params;
      const order = await orderRepository.findById(id, { includeRelations: true });
      if (!order) {
        return res.status(404).json({ success: false, message: 'Order not found' });
      }
      if (order.buyer) order.buyer = sanitizeUser(order.buyer);
      if (order.seller) order.seller = sanitizeUser(order.seller);
      // The desk pays the seller from this order. The settlement account belongs beside the
      // payout figure, masked, so the person releasing the money can see where it goes without
      // the full number leaving the database.
      order.sellerPayout = await payoutForSeller(order.sellerId);
      // The order desk needs the payment, not only the order: the refund control and the refund
      // outcome both live on the payment record, and without it the drawer showed "No payment
      // yet" on an order whose money was held or refunded.
      const payment = await db.payment.findFirst({
        where: { orderId: id },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, provider: true, status: true, amount: true,
          paidAt: true, heldAt: true, releasedAt: true, refundedAt: true,
        },
      });
      order.payment = payment
        ? { ...payment, refundReason: payment.status === 'REFUNDED' ? await latestRefundReason(payment.id) : null }
        : null;
      return res.status(200).json({ success: true, order });
    } catch (err) {
      next(err);
    }
  },

  async updateOrderStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { status, escrowStatus, fulfillmentStatus, trackingNumber, carrier } = req.body;

      // A status the database does not know used to reach Prisma and come back as a 500 with the
      // raw query in the message. An operator should get the allowed values instead.
      const ORDER_STATUSES = ['PROCESSING', 'IN_TRANSIT', 'DELIVERED', 'COMPLETED', 'CANCELLED'];
      if (status !== undefined && !ORDER_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Status must be one of: ${ORDER_STATUSES.join(', ')}`,
        });
      }

      const existing = await orderRepository.findById(id, { includeRelations: false });
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Order not found' });
      }

      const updatePayload = {};
      if (status) updatePayload.status = status;
      if (escrowStatus) updatePayload.escrowStatus = escrowStatus;
      // The desk types the same tracking text a seller does, and it lands on the same buyer-facing
      // page and invoice: the plain-text rule applies here too, and an empty value clears it.
      const tracking = orderStatusSchema
        .pick({ fulfillmentStatus: true, trackingNumber: true, carrier: true })
        .parse({ fulfillmentStatus, trackingNumber, carrier });
      if (tracking.fulfillmentStatus !== undefined) updatePayload.fulfillmentStatus = tracking.fulfillmentStatus || null;
      if (tracking.trackingNumber !== undefined) updatePayload.trackingNumber = tracking.trackingNumber || null;
      if (tracking.carrier !== undefined) updatePayload.carrier = tracking.carrier || null;

      const updated = await orderRepository.updateStatus(id, updatePayload);

      await auditLogRepository.create({
        adminUserId: req.user.id,
        action: 'ORDER_STATUS_CHANGED',
        entityType: 'ORDER',
        entityId: id,
        metadata: {
          previousStatus: existing.status,
          newStatus: status || existing.status,
          escrowStatus: escrowStatus || existing.escrowStatus,
        },
      });

      return res.status(200).json({
        success: true,
        message: 'Order updated successfully',
        order: updated,
      });
    } catch (err) {
      next(err);
    }
  },

  // ── 9. Notifications ──────────────────────────────────────────────
  async getNotifications(req, res, next) {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const { items, total } = await notificationRepository.findManyAdmin({ skip, limit });

      return res.status(200).json({
        success: true,
        items,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      });
    } catch (err) {
      next(err);
    }
  },

  // ── 10. Audit Logs ────────────────────────────────────────────────
  async getAuditLogs(req, res, next) {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const { action, entityType, adminUserId, entityId } = req.query;

      const { items, total } = await auditLogRepository.findMany({
        action: action || undefined,
        entityType: entityType || undefined,
        adminUserId: adminUserId || undefined,
        entityId: entityId || undefined,
        skip,
        limit,
      });

      // The filter menus are built from the log itself, so an action that appears for the first
      // time is filterable without editing the page. This block had been added to the
      // notifications handler by mistake, so /admin/audit-logs never returned a facets object.
      const rawFacets = await auditLogRepository.facets().catch(() => ({ actions: [], entityTypes: [] }));
      const facets = {
        actions: (rawFacets.actions || []).map((value) => ({ value, count: null })),
        entityTypes: (rawFacets.entityTypes || []).map((value) => ({ value, count: null })),
      };

      return res.status(200).json({
        success: true,
        items,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
        facets,
      });
    } catch (err) {
      next(err);
    }
  },
};

export default adminController;
