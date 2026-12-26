import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/three/build')) return 'three'
        },
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5183,
    strictPort: true,
    watch: {
      ignored: [
        '**/.tmp/**',
        '**/tmp/**',
        '**/research/**',
        '**/screenshots/**',
        '**/models/ECNU-Minhang*',
        '**/models/landmarks/**',
        '**/dist/**',
      ],
    },
  },
})
