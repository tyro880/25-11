const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const initSampleData = require('./init');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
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
    
    console.log('📚 检查并初始化示例数据...');
    initSampleData();
    
    app.listen(PORT, () => {
      console.log('\n✅ 后端服务启动成功！');
      console.log(`📍 服务地址: http://localhost:${PORT}`);
      console.log(`📡 API端点: http://localhost:${PORT}/api`);
      console.log(`💊 健康检查: http://localhost:${PORT}/health`);
      console.log('\n💡 使用说明:');
      console.log('   - 前端开发: 请在 frontend 目录下运行 npm run dev');
      console.log('   - 前后端将通过 http://localhost:3000 访问 API');
    });
  } catch (error) {
    console.error('❌ 启动失败:', error);
    process.exit(1);
  }
}

startServer();
