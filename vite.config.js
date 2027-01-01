import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

// Client-side routes the app owns. The static host serves index.html for a path only when
// something exists at that path, so each top-level route gets a copy of the built shell.
// Unknown paths then have nothing to serve and get the host's real 404 page (public/404.html)
// instead of a 200 that claims a missing page exists.
const SPA_ROUTES = [
  'marketplace', 'sellers', 'orders', 'offers', 'inventory', 'buyer-matching', 'analytics',
  'dashboard', 'admin', 'about', 'contact', 'faq', 'terms', 'privacy', 'refund-policy',
  'returns', 'shipping', 'cookies', 'grievance', 'how-it-works', 'resources', 'cart',
  'wishlist', 'login', 'signup', 'register', 'admin-login', 'forgot-password', 'reset-password',
  'verify-email', 'profile', 'settings', 'notifications', 'demand', 'buyer-dashboard',
]

// Every route used to ship the same <title> and description until React ran, so a crawler or a
// link preview read the home page's tags on /terms and /faq. These six carry their own head tags
// in the static HTML; the rest keep the shell's and get the right tags once the app boots.
const ROUTE_META = {
  '': {
    title: 'Dead2Deal — Turn Dead Stock into Live Deals',
    description: 'India\'s trusted B2B platform to buy and sell surplus, slow-moving and excess inventory. Verified sellers, GST-invoiced orders, no auctions.',
  },
  marketplace: {
    title: 'Marketplace — Dead2Deal',
    description: 'Browse surplus and excess inventory from verified Indian sellers, with the declared condition and location on every listing.',
  },
  about: {
    title: 'About — Dead2Deal',
    description: 'What Dead2Deal is for: turning dead stock into live deals for Indian manufacturers and traders.',
  },
  terms: {
    title: 'Terms of Service — Dead2Deal',
    description: 'The terms that govern buying and selling on Dead2Deal.',
  },
  privacy: {
    title: 'Privacy Policy — Dead2Deal',
    description: 'What Dead2Deal collects, why, and how to reach the grievance officer.',
  },
  faq: {
    title: 'FAQ — Dead2Deal',
    description: 'Answers on listings, RFQs, GST invoices, freight and payouts on Dead2Deal.',
  },
};

const escapeAttr = (value) => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function withRouteHead(html, route, siteUrl) {
  const meta = ROUTE_META[route];
  if (!meta) return html;
  // No trailing slash: every internal link and every route in the app is written without one,
  // and the host answers both. One canonical form, matching what the site itself links to.
  const url = route ? `${siteUrl.replace(/\/$/, '')}/${route}` : `${siteUrl.replace(/\/$/, '')}/`;
  let out = html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeAttr(meta.title)}</title>`)
    .replace(/<meta name="description" content="[\s\S]*?"\s*\/>/, `<meta name="description" content="${escapeAttr(meta.description)}" />`)
    .replace(/<meta property="og:title" content="[\s\S]*?"\s*\/>/, `<meta property="og:title" content="${escapeAttr(meta.title)}" />`)
    .replace(/<meta property="og:description" content="[\s\S]*?"\s*\/>/, `<meta property="og:description" content="${escapeAttr(meta.description)}" />`);
  const head = `    <link rel="canonical" href="${escapeAttr(url)}" />\n    <meta property="og:url" content="${escapeAttr(url)}" />\n  </head>`;
  return out.replace(/\s*<\/head>/, `\n${head}`);
}

function spaRouteStubs() {
  let outDir = 'dist'
  return {
    name: 'd2d-spa-route-stubs',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const shellPath = path.join(outDir, 'index.html')
      if (!fs.existsSync(shellPath)) return
      const siteUrl = process.env.VITE_SITE_URL || 'https://dead2deal-web.onrender.com'
      const shell = fs.readFileSync(shellPath, 'utf8')
      // The root page gets its own head too.
      fs.writeFileSync(shellPath, withRouteHead(shell, '', siteUrl))
      for (const route of SPA_ROUTES) {
        const dir = path.join(outDir, route)
        fs.mkdirSync(dir, { recursive: true })
        fs.writeFileSync(path.join(dir, 'index.html'), withRouteHead(shell, route, siteUrl))
      }
      this.info?.(`spa-route-stubs: wrote ${SPA_ROUTES.length} route shells`)
    },
  }
}

// `base` matters for the deployed site: GitHub Pages serves a project under
// /<repo>/, and an app built for "/" loads none of its assets there (the page comes up
// blank). Local dev and any root-hosted deploy keep "/".
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react(), spaRouteStubs()],
  server: {
    port: 5173,
    open: true,
  },
})
