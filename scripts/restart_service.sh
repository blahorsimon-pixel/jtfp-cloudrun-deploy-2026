#!/bin/bash
# 房源商城服务重启脚本（使用PM2管理）

set -e

echo "=== 房源商城服务重启 ==="
echo "时间: $(date)"

# 项目根目录
PROJECT_ROOT="/www/wwwroot/jtfp"
cd "$PROJECT_ROOT"

# 1. 检查PM2是否安装
echo "1. 检查PM2..."
if ! command -v pm2 &> /dev/null; then
    echo "❌ PM2未安装，正在安装..."
    npm install -g pm2
fi

# 2. 检查数据库连接
echo "2. 检查数据库连接..."
DB_NAME="jtfp_property"
DB_USER="jintaisql"
if mysql -u "$DB_USER" -pxiaofusql "$DB_NAME" -e "SELECT 1" &>/dev/null; then
    echo "✅ 数据库连接正常"
else
    echo "⚠️  数据库连接失败，请检查数据库配置"
fi

# 3. 检查构建产物
echo "3. 检查构建产物..."
if [ ! -f "$PROJECT_ROOT/dist/index.js" ]; then
    echo "⚠️  构建产物不存在，开始构建..."
    npm run build
    echo "✅ 构建完成"
else
    echo "✅ 构建产物存在"
fi

# 4. 确保日志目录存在
echo "4. 创建日志目录..."
mkdir -p "$PROJECT_ROOT/logs"

# 5. 重启PM2服务
echo "5. 重启PM2服务..."
if pm2 describe jtfp-server &>/dev/null; then
    echo "服务已存在，执行reload（零停机重启）..."
    pm2 reload ecosystem.config.js --update-env
else
    echo "服务不存在，启动新服务..."
    pm2 start ecosystem.config.js
fi

# 6. 保存PM2配置
echo "6. 保存PM2配置..."
pm2 save

# 7. 等待服务启动
echo "7. 等待服务启动..."
sleep 5

# 8. 检查服务状态
echo "8. 检查服务状态..."
pm2 list

# 9. 测试健康检查
echo ""
echo "9. 测试健康检查..."
HEALTH_URL="http://localhost:6200/health"
if curl -s "$HEALTH_URL" | grep -q '"ok":true'; then
    echo "✅ 健康检查通过"
    curl -s "$HEALTH_URL"
    echo ""
else
    echo "❌ 健康检查失败"
fi

# 10. 显示最新日志
echo ""
echo "10. 最新日志（最后10行）..."
pm2 logs jtfp-server --lines 10 --nostream

echo ""
echo "=== 服务重启完成 ==="
echo "服务状态: pm2 status"
echo "查看日志: pm2 logs jtfp-server"
echo "停止服务: pm2 stop jtfp-server"
echo "重启服务: pm2 reload jtfp-server"
echo ""
echo "访问地址："
echo "  - Admin后台: https://www.jintai.cloud/admin/"
echo "  - H5商城:    https://www.jintai.cloud/h5/"
echo "  - API健康:   http://localhost:6200/health"
