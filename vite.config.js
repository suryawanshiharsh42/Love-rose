import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base must match the GitHub repo name so the live page finds its files
export default defineConfig({ base: '/Love-rose/', plugins: [react()] })
