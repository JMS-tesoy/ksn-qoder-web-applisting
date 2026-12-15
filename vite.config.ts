import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    strictPort: true,
    // Public tunnel hostnames (localhost.run rotates subdomains within these suffixes).
    allowedHosts: ['.lhr.life', '.localhost.run', '.devtunnels.ms'],
  },
});
