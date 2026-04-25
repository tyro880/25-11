const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const initSampleData = require('./init');
const net = require('net');

const app = express();
const DEFAULT_PORT = 3001;

function findAvailablePort(startPort) {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    
    server.once('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.log(`⚠️  端口 ${startPort} 已被占用，尝试端口 ${startPort + 1}...`);
        server.close(() => {
          resolve(findAvailablePort(startPort + 1));
        });
      } else {
        reject(err);
      }
    });

    server.once('listening', () => {
      const port = server.address().port;
      server.close(() => {
        resolve(port);
      });
    });

    server.listen(startPort);
  });
}

function getFrontendCORSOrigins() {
  const frontendPorts = [3000, 3001, 3002, 3003, 3004, 3005, 3006, 3007, 3008, 3009, 3010];
  const origins = [];
  frontendPorts.forEach(port => {
    origins.push(`http://localhost:${port}`);
    origins.push(`http://127.0.0.1:${port}`);
  });
  return origins;
}

app.use(cors({
  origin: getFrontendCORSOrigins(),
  credentials: true
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.use('/api', routes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  
  if (err.message.includes('只支持PDF文件')) {
    return res.status(400).json({ error: err.message });
  }
  
  if (err.message.includes('too large')) {
    return res.status(413).json({ error: '文件大小超过限制（最大50MB）' });
  }
  
  res.status(500).json({ error: '服务器内部错误' });
});

app.use('*', (req, res) => {
  res.status(404).json({ error: '接口不存在' });
});

async function startServer() {
  try {
    console.log('🚀 正在初始化参考文献管理系统...\n');
    
    const requestedPort = parseInt(process.argv[2]) || parseInt(process.env.PORT) || DEFAULT_PORT;
    console.log(`🔍 检查端口 ${requestedPort} 是否可用...`);
    
    const PORT = await findAvailablePort(requestedPort);
    
    if (PORT !== requestedPort) {
      console.log(`✅ 端口 ${requestedPort} 已被占用，自动切换到端口 ${PORT}`);
    } else {
      console.log(`✅ 端口 ${PORT} 可用`);
    }
    
    console.log('\n📚 检查并初始化示例数据...');
    initSampleData();
    
    app.listen(PORT, () => {
      console.log('\n========================================');
      console.log('  ✅ 后端服务启动成功！');
      console.log('========================================');
      console.log(`📍 服务地址: http://localhost:${PORT}`);
      console.log(`📡 API端点: http://localhost:${PORT}/api`);
      console.log(`💊 健康检查: http://localhost:${PORT}/health`);
      console.log(`\n� 启动信息:`);
      console.log(`   - 命令行参数: ${process.argv[2] || '未指定'}`);
      console.log(`   - 环境变量 PORT: ${process.env.PORT || '未设置'}`);
      console.log(`   - 实际使用端口: ${PORT}`);
      console.log(`\n💡 前端配置:`);
      console.log(`   - 请在前端配置中设置 API 地址为 http://localhost:${PORT}`);
      console.log(`   - 或在启动前端时设置 VITE_BACKEND_PORT=${PORT}`);
    });
  } catch (error) {
    console.error('❌ 启动失败:', error);
    process.exit(1);
  }
}

startServer();
