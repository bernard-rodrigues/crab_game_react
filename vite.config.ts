import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  // Served from the domain root (Vercel: https://crab-game-react.vercel.app/).
  // The GitHub Pages deploy lives under /crab_game_react/ and passes its own
  // --base in the "predeploy" script. A wrong base makes the built page
  // request its assets from the wrong path and load blank.
  base: '/',
  plugins: [
    react(),
    tailwindcss()
  ],
})
