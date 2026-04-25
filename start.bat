@echo off
echo ========================================
echo   参考文献管理工具 - 一键启动脚本
echo ========================================
echo.

echo [1/4] 检查 Node.js 是否安装...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未找到 Node.js，请先安装 Node.js
    echo 下载地址: https://nodejs.org/
    pause
    exit /b 1
)
echo [OK] Node.js 已安装
echo.

echo [2/4] 安装后端依赖...
cd backend
if not exist "node_modules" (
    call npm install
    if %errorlevel% neq 0 (
        echo [错误] 后端依赖安装失败
        pause
        exit /b 1
    )
) else (
    echo [跳过] 后端依赖已存在
)
cd ..
echo.

echo [3/4] 安装前端依赖...
cd frontend
if not exist "node_modules" (
    call npm install
    if %errorlevel% neq 0 (
        echo [错误] 前端依赖安装失败
        pause
        exit /b 1
    )
) else (
    echo [跳过] 前端依赖已存在
)
cd ..
echo.

echo [4/4] 启动服务...
echo.
echo ========================================
echo   服务启动中，请稍候...
echo ========================================
echo.
echo 后端地址: http://localhost:3001
echo 前端地址: http://localhost:3000
echo.
echo 按 Ctrl+C 停止服务
echo ========================================
echo.

start "Backend" cmd /k "cd backend && npm start"
timeout /t 3 /nobreak >nul
start "Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo 服务已启动！
echo 请在浏览器中打开: http://localhost:3000
echo.
pause
