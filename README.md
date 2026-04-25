# 参考文献管理工具

一个完整的参考文献管理工具，支持从PDF上传、自动解析、格式转换和导出功能。

## 功能特性

### 📄 **PDF智能解析**
- 拖拽上传PDF论文
- 自动提取标题、作者、年份、期刊名
- 使用正则+启发规则，无需AI接口

### 📚 **文献库管理**
- 左侧文献库列表
- 按年份/作者/标签筛选
- 批量勾选操作
- 搜索功能

### ✏️ **元数据编辑**
- 中间详情页显示文献元数据
- 手动修正自动提取错误
- 打标签、写备注

### 📋 **引用格式预览**
- 右侧实时预览引用格式
- 支持 GB/T 7714、APA、MLA 三种格式
- 一键复制到剪贴板

### 📤 **导出功能**
- 选中的文献生成标准参考文献列表
- 可直接粘贴到 Word
- 支持多种引用格式

## 技术架构

- **前端**: React 18 + Vite
- **后端**: Node.js + Express
- **数据库**: SQLite (better-sqlite3)
- **PDF解析**: pdf-parse

## 项目结构

```
25-11/
├── backend/                 # 后端项目
│   ├── package.json
│   └── src/
│       ├── server.js       # 服务入口
│       ├── database.js      # 数据库配置
│       ├── init.js        # 初始化脚本(示例数据)
│       ├── routes/
│       │   └── index.js    # API路由
│       ├── formatters/
│       │   └── citationFormatter.js  # 引用格式转换器
│       └── parsers/
│           └── pdfParser.js  # PDF解析器
├── frontend/              # 前端项目
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css
│       ├── components/
│       │   ├── DropZone.jsx
│       │   ├── UploadModal.jsx
│       │   ├── ReferenceList.jsx
│       │   ├── DetailPanel.jsx
│       │   ├── CitationPanel.jsx
│       │   └── ExportModal.jsx
│       └── services/
│           └── api.js
└── start.bat              # 一键启动脚本
```

## 快速开始

### 方式一：一键启动（推荐）

双击运行根目录下的 `start.bat` 文件，脚本会自动：
1. 检查 Node.js 环境
2. 安装后端和前端依赖
3. 启动后端服务 (端口 3001)
4. 启动前端开发服务器 (端口 3000)

### 方式二：手动启动

**1. 安装依赖**

```bash
# 后端
cd backend
npm install

# 前端
cd ../frontend
npm install
```

**2. 启动服务**

```bash
# 终端1 - 启动后端
cd backend
npm start

# 终端2 - 启动前端
cd frontend
npm run dev
```

**3. 访问应用**

打开浏览器访问 http://localhost:3000

## API 接口

### 文献管理
- `GET /api/references` - 获取文献列表
- `GET /api/references/:id` - 获取文献详情
- `POST /api/references` - 创建文献
- `PUT /api/references/:id` - 更新文献
- `DELETE /api/references/:id` - 删除文献
- `DELETE /api/references` - 批量删除文献

### PDF解析
- `POST /api/references/parse` - 上传并解析PDF

### 引用格式
- `GET /api/format/:style/:id` - 获取单篇引用格式
- `POST /api/format/batch/:style` - 批量格式化

### 标签管理
- `GET /api/tags` - 获取标签列表
- `POST /api/tags` - 创建标签
- `PUT /api/tags/:id` - 更新标签
- `DELETE /api/tags/:id` - 删除标签

## 支持的引用格式

### GB/T 7714-2015
- 期刊论文: [J]
- 会议论文: [C]
- 图书: [M]
- 学位论文: [D]
- 报告: [R]

### APA 7th Edition
- 作者. (年份). 标题. 期刊名, 卷号(期号), 页码.

### MLA 9th Edition
- 作者. "标题". 期刊名, vol. 卷号, no. 期号, 年份, pp. 页码.

## 示例数据

首次启动时会自动导入示例文献：
- Attention Is All You Need (Transformer)
- BERT: Pre-training of Deep Bidirectional Transformers
- Generative Adversarial Nets (GANs)
- Deep Learning (深度学习教材)
- ImageNet Classification with Deep Convolutional Neural Networks (AlexNet)

## 开发说明

### 后端开发

```bash
cd backend
npm run dev    # 使用 nodemon 热重载
```

### 前端开发

```bash
cd frontend
npm run dev      # Vite 开发服务器
npm run build    # 构建生产版本
```

## License

MIT
