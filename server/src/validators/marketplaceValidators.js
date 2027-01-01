import { z } from 'zod';
import { isValidGstin } from '../utils/gstin.js';
import { LISTING_CATEGORIES } from '../constants/categories.js';
import { LIMITS } from '../constants/limits.js';
import { checkContactGuard } from '../utils/contactGuard.js';
import { plainText, optionalPlainText } from './sanitize.js';

// ── Shared message refine helper ──────────────────────────────────────────
// Rejects any message that contains direct contact info (phone, email, etc.)
// Admins bypass this at the controller level, not here.
function noContactInfo(val) {
  if (!val) return true; // Optional fields are fine when empty
  return !checkContactGuard(val).blocked;
}

const CONTACT_MSG =
  'Direct contact details (phone, email, WhatsApp, etc.) are not permitted in messages. ' +
  'All communication must remain within the Dead2Deal platform.';

const LISTING_CONTACT_MSG =
  'Direct contact details (phone, email, WhatsApp, etc.) are not permitted in a listing. ' +
  'All communication must remain within the Dead2Deal platform.';

// The listing shape on its own, before the cross-field rule. A partial update has to be derived
// from a plain object: `.partial()` does not exist on the refined schema that used to be exported
// here, so every edit of a listing answered 500 before reaching the database.
export const inventoryBaseSchema = z.object({
  title: plainText(160, 'Title')
    .refine((v) => v.length >= 3, { message: 'Title must be at least 3 characters long' })
    .refine(noContactInfo, { message: LISTING_CONTACT_MSG }),
  category: z.enum(LISTING_CATEGORIES, {
    error: `Category must be one of: ${LISTING_CATEGORIES.join(', ')}.`,
  }),
  quantity: z.coerce
    .number()
    .int('Quantity must be a whole number of units')
    .positive('Quantity must be a positive integer')
    .max(LIMITS.LISTING_MAX_QUANTITY, `Quantity cannot be more than ${LIMITS.LISTING_MAX_QUANTITY.toLocaleString('en-IN')} units on one listing`),
  unitPrice: z.coerce
    .number()
    .positive('Unit price must be greater than 0')
    .max(LIMITS.LISTING_MAX_UNIT_PRICE, `Unit price cannot be more than ${LIMITS.LISTING_MAX_UNIT_PRICE.toLocaleString('en-IN')} per unit`),
  moq: z.coerce.number().int().positive().optional().default(1),
  condition: z.enum(['NEW_UNUSED', 'OPEN_BOX', 'USED', 'REFURBISHED'], {
    error: 'Invalid condition. Allowed values: NEW_UNUSED, OPEN_BOX, USED, REFURBISHED.',
  }),
  status: z.enum(['ACTIVE', 'DRAFT', 'AT_RISK', 'SOLD']).optional().default('ACTIVE'),
  // A seller could otherwise put a phone number in the description and take the deal
  // off-platform, which is exactly what the contact rule exists to prevent.
  description: optionalPlainText(4000, 'Description').refine((v) => v === undefined || noContactInfo(v), { message: LISTING_CONTACT_MSG }),
  warehouseLocation: optionalPlainText(200, 'Warehouse location'),
  locationCity: z.string().optional(),
  locationState: z.string().optional(),
  unit: z.string().optional().default('Units'),
  brand: optionalPlainText(80, 'Brand'),
  model: optionalPlainText(80, 'Model'),
  images: z.union([z.array(z.string()), z.string()]).optional(),
  // HSN/SAC is what a GST invoice line needs; without it the buyer cannot claim input credit.
  // The client has used three spellings for it, so all three are accepted and stored as hsnCode.
  hsnCode: z.preprocess(
    (v) => (v === '' || v === null ? undefined : v),
    z.string().trim().max(20, 'HSN/SAC is at most 20 characters').optional()
  ),
  sku: z.string().optional(),
  originalPrice: z.coerce.number().optional(),
  minPrice: z.coerce.number().optional(),
  intelligence: z.any().optional(), // Seller decision-support
});

const moqWithinQuantity = (data) => Number(data.moq || 1) <= Number(data.quantity);
const MOQ_MESSAGE = 'Minimum order quantity cannot be more than the quantity you are listing.';

export const inventorySchema = inventoryBaseSchema.refine(moqWithinQuantity, {
  // A minimum order quantity larger than the stock on the listing is unsellable: the buyer is
  // asked for 1,000 units on a lot of 500, and the deal can never be placed.
  message: MOQ_MESSAGE,
  path: ['moq'],
});

/**
 * A partial update of a listing.
 *
 * Every field is optional, and the MOQ rule is checked in the controller against the stored
 * listing when the payload carries only one of the two numbers.
 */
export const inventoryUpdateSchema = inventoryBaseSchema.partial();

export const inventoryStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'DRAFT', 'AT_RISK', 'SOLD'], {
    error: 'Status must be ACTIVE, DRAFT, AT_RISK, or SOLD.',
  }),
});

export const rfqSchema = z.object({
  inventoryItemId: z.string().min(1, 'Product/inventory item ID is required'),
  quantity: z.coerce
    .number()
    .int('Quantity must be a whole number of units')
    .positive('Quantity must be greater than 0')
    .max(LIMITS.RFQ_MAX_QUANTITY, `Quantity cannot be more than ${LIMITS.RFQ_MAX_QUANTITY.toLocaleString('en-IN')} units`),
  requestedPrice: z.coerce
    .number()
    .positive('Requested price must be greater than 0')
    .max(LIMITS.RFQ_MAX_PRICE, `Price cannot be more than ${LIMITS.RFQ_MAX_PRICE.toLocaleString('en-IN')} per unit`)
    .optional(),
  targetPrice: z.coerce.number().positive().max(LIMITS.RFQ_MAX_PRICE).optional(),
  message: z
    .string()
    .max(2000, 'A message cannot be longer than 2000 characters')
    .optional()
    .refine(noContactInfo, { message: CONTACT_MSG }),
  notes: z
    .string()
    .max(2000, 'Notes cannot be longer than 2000 characters')
    .optional()
    .refine(noContactInfo, { message: CONTACT_MSG }),
});

export const offerSchema = z.object({
  rfqId: z.string().min(1, 'RFQ ID is required'),
  amount: z.coerce.number().positive('Offer price must be greater than 0'),
  quantity: z.coerce.number().int().positive('Quantity must be greater than 0'),
  message: z
    .string()
    .optional()
    .refine(noContactInfo, { message: CONTACT_MSG }),
});

export const counterOfferSchema = z.object({
  price: z.coerce.number().positive('Counter price must be greater than 0'),
  quantity: z.coerce.number().int().positive().optional(),
  message: z
    .string()
    .optional()
    .refine(noContactInfo, { message: CONTACT_MSG }),
});

// Order totals are never accepted from the client. The server prices the order from the
// inventory listing (or the accepted offer) inside the same transaction that reserves stock,
// so a forged `totalAmount` in the request body is dropped by this schema and has no effect.
export const orderSchema = z.object({
  offerId: z.string().min(1).optional(),
  rfqId: z.string().min(1).optional(),
  inventoryItemId: z.string().min(1, 'Inventory item ID is required'),
  quantity: z.coerce.number().int().positive('Quantity must be greater than 0'),
  shippingAddress: z
    .string()
    .trim()
    .min(10, 'A delivery address is required: add the full address the goods should be delivered to.')
    .max(500, 'That address is too long: keep it under 500 characters.'),
  // Optional: the buyer's GSTIN for the invoice. Checked for shape only - the platform cannot
  // verify it here, and a buyer without one can still order.
  buyerGstin: z
    .string()
    .trim()
    .toUpperCase()
    .refine((v) => v === '' || isValidGstin(v), 'That is not a valid GSTIN: check the 15 characters and the check digit.')
    .optional(),
});

export const orderBuyerGstinSchema = z.object({
  buyerGstin: z
    .string()
    .trim()
    .toUpperCase()
    .refine((v) => v === '' || isValidGstin(v), 'That is not a valid GSTIN: check the 15 characters and the check digit.')
    .or(z.literal('')),
});

// Tracking text a seller types and a buyer, an invoice and a carrier's system later read. It is
// plain text like every other typed field on the platform: the listing form refuses markup, so the
// dispatch form does too. null and '' are how a seller clears a number entered by mistake, so an
// empty value is accepted and means "no value".
const clearablePlainText = (max, label) =>
  z.preprocess((v) => (v === null ? '' : v), plainText(max, label)).optional();

export const orderStatusSchema = z.object({
  status: z.enum(['PROCESSING', 'IN_TRANSIT', 'DELIVERED', 'COMPLETED', 'CANCELLED']).optional(),
  carrier: clearablePlainText(80, 'Carrier'),
  trackingNumber: clearablePlainText(80, 'Tracking number'),
  fulfillmentStatus: clearablePlainText(40, 'Fulfilment status'),
});
