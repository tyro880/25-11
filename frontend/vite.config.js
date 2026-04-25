import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'

function getBackendPort() {
  const portFile = path.join(__dirname, '..', '.backend-port');
  try {
    if (fs.existsSync(portFile)) {
      const port = parseInt(fs.readFileSync(portFile, 'utf8').trim());
      if (port > 0 && port < 65536) {
        return port;
      }
    }
  } catch (err) {
    console.log('⚠️  未找到后端端口文件，使用默认端口 3001');
  }
  return 3001;
}

const backendPort = getBackendPort();
console.log(`🔌 前端代理到后端端口: ${backendPort}`);

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    strictPort: false,
    proxy: {
      '/api': {
        target: `http://localhost:${backendPort}`,
        changeOrigin: true,
      },
    },
  },
})
