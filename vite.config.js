export default {
  build: { outDir: 'dist/client', emptyOutDir: true },
  server: {
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem}',
        '**/.git/**',
        '**/.data/**',
        '**/.uploads/**',
        '**/server/**',
      ],
    },
  },
}
