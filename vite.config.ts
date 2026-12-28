import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages serves the app from /crab_game_react/ (see "homepage" in
  // package.json). Without this, the built page requests /assets/... at the
  // domain root and loads blank.
  base: '/crab_game_react/',
  plugins: [
    react(),
    tailwindcss()
  ],
})
