import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// `base` matters for the deployed site: GitHub Pages serves a project under
// /<repo>/, and an app built for "/" loads none of its assets there (the page comes up
// blank). Local dev and any root-hosted deploy keep "/".
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
  },
})
