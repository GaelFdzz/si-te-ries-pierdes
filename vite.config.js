import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base relativa: el sitio funciona aunque el hosting lo sirva en una subcarpeta.
export default defineConfig({ base: './', plugins: [react()] })
