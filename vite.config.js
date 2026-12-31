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
  'verify-email', 'profile', 'settings', 'notifications', 'demand',
]

function spaRouteStubs() {
  let outDir = 'dist'
  return {
    name: 'd2d-spa-route-stubs',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const shell = path.join(outDir, 'index.html')
      if (!fs.existsSync(shell)) return
      const html = fs.readFileSync(shell)
      for (const route of SPA_ROUTES) {
        const dir = path.join(outDir, route)
        fs.mkdirSync(dir, { recursive: true })
        fs.writeFileSync(path.join(dir, 'index.html'), html)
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
