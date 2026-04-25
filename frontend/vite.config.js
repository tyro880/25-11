import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backendPort = parseInt(env.VITE_BACKEND_PORT) || 3001
  
  console.log('🔌 前端配置:');
  console.log(`   - 后端端口: ${backendPort}`);
  console.log(`   - API 地址: http://localhost:${backendPort}/api`);
  
  return {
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
  }
})
