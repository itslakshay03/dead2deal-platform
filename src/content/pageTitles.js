/**
 * Titles for the signed-in area.
 *
 * The public pages set their own title with `usePageMeta`. The signed-in pages are many and
 * share two layouts, so the title is resolved from the route once, in the layout, rather than
 * repeated in every page. Order matters: the first pattern that matches wins, so the more
 * specific paths come first.
 */
const ROUTES = [
  // Admin
  { pattern: /^\/admin$/, title: 'Operations dashboard | Dead2Deal', description: 'The Dead2Deal operations desk: queues, orders and platform health.' },
  { pattern: /^\/admin\/users/, title: 'Users | Dead2Deal admin', description: 'Accounts on the Dead2Deal platform.' },
  { pattern: /^\/admin\/buyers/, title: 'Buyers | Dead2Deal admin', description: 'Buyer accounts and their activity on Dead2Deal.' },
  { pattern: /^\/admin\/sellers/, title: 'Sellers | Dead2Deal admin', description: 'Seller accounts, verification state and listings.' },
  { pattern: /^\/admin\/inventory/, title: 'Inventory | Dead2Deal admin', description: 'Every listing on the platform.' },
  { pattern: /^\/admin\/rfqs/, title: 'RFQs | Dead2Deal admin', description: 'Requests for quotation raised by buyers.' },
  { pattern: /^\/admin\/offers/, title: 'Offers | Dead2Deal admin', description: 'Offers and counter-offers between buyers and sellers.' },
  { pattern: /^\/admin\/orders/, title: 'Orders | Dead2Deal admin', description: 'Orders, payment state and payouts.' },
  { pattern: /^\/admin\/disputes/, title: 'Disputes | Dead2Deal admin', description: 'Disputes raised on orders and their resolutions.' },
  { pattern: /^\/admin\/kyc/, title: 'Verification queue | Dead2Deal admin', description: 'Businesses waiting for their details to be checked.' },
  { pattern: /^\/admin\/analytics/, title: 'Platform analytics | Dead2Deal admin', description: 'Listings, orders and value across the platform.' },
  { pattern: /^\/admin\/audit-logs/, title: 'Audit log | Dead2Deal admin', description: 'What changed on the platform, and who changed it.' },
  { pattern: /^\/admin\/notifications/, title: 'Notifications | Dead2Deal admin', description: 'Platform notifications.' },
  { pattern: /^\/admin\/settings/, title: 'Settings | Dead2Deal admin', description: 'The platform configuration the client controls.' },

  // Seller and buyer
  { pattern: /^\/buyer-dashboard/, title: 'Your dashboard | Dead2Deal', description: 'Your requests, orders and saved lots on Dead2Deal.' },
  { pattern: /^\/dashboard\/settings/, title: 'Account settings | Dead2Deal', description: 'Your Dead2Deal account settings.' },
  { pattern: /^\/dashboard/, title: 'Dashboard | Dead2Deal', description: 'Your listings, offers and orders on Dead2Deal.' },
  { pattern: /^\/inventory\/new|^\/inventory\/add/, title: 'List new stock | Dead2Deal', description: 'Put surplus stock up for sale on Dead2Deal.' },
  { pattern: /^\/inventory\/edit/, title: 'Edit listing | Dead2Deal', description: 'Edit a listing on Dead2Deal.' },
  { pattern: /^\/inventory/, title: 'Inventory | Dead2Deal', description: 'Your stock, its age and its status.' },
  { pattern: /^\/offers\/rfq\/new/, title: 'New request for quotation | Dead2Deal', description: 'Ask a seller for a price on a lot.' },
  { pattern: /^\/offers\/rfq/, title: 'Request for quotation | Dead2Deal', description: 'A request for quotation and the seller\'s answer.' },
  { pattern: /^\/offers/, title: 'Offers | Dead2Deal', description: 'Offers you have sent or received.' },
  { pattern: /^\/orders\/.+/, title: 'Order | Dead2Deal', description: 'One order, its status history and its money.' },
  { pattern: /^\/orders/, title: 'Orders | Dead2Deal', description: 'Your orders and where each one stands.' },
  { pattern: /^\/wishlist/, title: 'Saved items | Dead2Deal', description: 'Listings you saved for later.' },
  { pattern: /^\/cart/, title: 'Cart | Dead2Deal', description: 'The lots you are about to request or buy.' },
  { pattern: /^\/notifications/, title: 'Notifications | Dead2Deal', description: 'Offers, orders and account activity.' },
  { pattern: /^\/profile/, title: 'Your profile | Dead2Deal', description: 'Your company and contact details.' },
  { pattern: /^\/settings/, title: 'Settings | Dead2Deal', description: 'Your Dead2Deal settings.' },
  { pattern: /^\/analytics\/.+/, title: 'Listing performance | Dead2Deal', description: 'How one listing is performing.' },
  { pattern: /^\/analytics/, title: 'Analytics | Dead2Deal', description: 'How your listings are performing.' },
  { pattern: /^\/buyer-matching/, title: 'Buyer matching | Dead2Deal', description: 'Buyers whose requirements match your stock.' },
  { pattern: /^\/demand/, title: 'Demand | Dead2Deal', description: 'What buyers are looking for right now.' },
];

export function titleForPath(pathname) {
  // Returns null for the public pages, which set their own title where they are defined.
  return ROUTES.find((r) => r.pattern.test(pathname)) || null;
}

export default ROUTES;
