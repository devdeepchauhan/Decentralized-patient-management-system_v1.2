import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const proxy = mode === 'test' ? undefined : { '/api': 'http://127.0.0.1:5000' }
  return {
    plugins: [react()],
    server: { proxy },
    preview: { proxy },
  }
})
