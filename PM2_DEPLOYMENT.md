# PM2 部署和运维文档

## 概述

本项目使用 PM2 作为 Node.js 应用的进程管理器，确保后台 API 服务持续稳定运行。

## PM2 配置

### 配置文件

配置文件位置：`/www/wwwroot/jtfp/ecosystem.config.js`

### 关键配置项

| 配置项 | 值 | 说明 |
|--------|-----|------|
| `name` | jtfp-server | 应用名称 |
| `instances` | 2 | cluster 模式，2 个实例 |
| `exec_mode` | cluster | 启用集群模式 |
| `autorestart` | true | 自动重启 |
| `max_memory_restart` | 300M | 内存超限自动重启 |
| `wait_ready` | true | 等待 ready 信号再接流量 |
| `listen_timeout` | 10000 | ready 超时时间（毫秒） |
| `min_uptime` | 10s | 最小运行时间 |
| `max_restarts` | 10 | 最大重启次数 |
| `restart_delay` | 4000 | 重启延迟（毫秒） |

### 环境变量

主要环境变量在 `env_production` 中配置：

- `PORT`: 6200 - 服务端口
- `NODE_ENV`: production - 运行环境
- `DB_HOST`: 数据库主机
- `DB_NAME`: jtfp_property - 数据库名称
- `ADMIN_TOKEN`: 管理员令牌

## PM2 常用命令

### 基础操作

```bash
# 启动服务
pm2 start ecosystem.config.js

# 停止服务
pm2 stop jtfp-server

# 重启服务
pm2 restart jtfp-server

# 重载服务（零停机）
pm2 reload jtfp-server

# 删除服务
pm2 delete jtfp-server

# 查看服务列表
pm2 list

# 查看服务详情
pm2 info jtfp-server

# 查看服务状态
pm2 status
```

### 日志管理

```bash
# 查看实时日志
pm2 logs jtfp-server

# 查看最近 100 行日志
pm2 logs jtfp-server --lines 100

# 查看错误日志
pm2 logs jtfp-server --err

# 清空日志
pm2 flush

# 重载所有日志
pm2 reloadLogs
```

### 监控和调试

```bash
# 实时监控
pm2 monit

# 查看 CPU 和内存使用
pm2 status

# 生成启动脚本
pm2 startup

# 保存当前进程列表
pm2 save

# 恢复保存的进程列表
pm2 resurrect
```

## 日志轮转

### pm2-logrotate 配置

已安装 pm2-logrotate 模块，配置如下：

- `max_size`: 50M - 单个日志文件最大 50MB
- `retain`: 15 - 保留最近 15 个日志文件
- `compress`: true - 压缩旧日志文件
- `rotateInterval`: 0 0 * * * - 每天凌晨轮转

### 查看日志轮转配置

```bash
pm2 conf pm2-logrotate
```

### 修改日志轮转配置

```bash
# 修改最大文件大小
pm2 set pm2-logrotate:max_size 100M

# 修改保留数量
pm2 set pm2-logrotate:retain 30

# 修改压缩选项
pm2 set pm2-logrotate:compress true
```

## 开机自启

### 配置开机自启

```bash
# 生成启动脚本（只需执行一次）
pm2 startup

# 保存当前进程列表
pm2 save
```

### 检查自启状态

```bash
# 检查 systemd 服务状态
systemctl status pm2-root

# 检查是否已启用
systemctl is-enabled pm2-root
```

### 禁用开机自启

```bash
pm2 unstartup systemd
```

## 监控脚本

### PM2 监控脚本

位置：`/www/wwwroot/jtfp/scripts/pm2-monitor.sh`

功能：
- 检查 PM2 守护进程
- 检查服务状态
- 自动重启异常服务
- 健康检查端点验证
- 记录监控日志

运行方式：
```bash
/www/wwwroot/jtfp/scripts/pm2-monitor.sh
```

建议配置 cron 定时任务（每 5 分钟执行一次）：
```bash
# 编辑 crontab
crontab -e

# 添加以下行
*/5 * * * * /www/wwwroot/jtfp/scripts/pm2-monitor.sh >> /www/wwwroot/jtfp/logs/cron-monitor.log 2>&1
```

### 服务检查脚本

位置：`/www/wwwroot/jtfp/scripts/check-services.sh`

功能：
- 全面检查 PM2 服务状态
- 检查端口监听
- 检查健康检查端点
- 检查前端静态文件
- 检查日志文件
- 检查数据库连接
- 检查系统资源

运行方式：
```bash
/www/wwwroot/jtfp/scripts/check-services.sh
```

### 重启脚本

位置：`/www/wwwroot/jtfp/scripts/restart_service.sh`

功能：
- 检查构建产物
- 使用 PM2 重启服务
- 验证健康检查

运行方式：
```bash
/www/wwwroot/jtfp/scripts/restart_service.sh
```

## 故障排查

### 服务无法启动

1. 检查构建产物是否存在
```bash
ls -la /www/wwwroot/jtfp/dist/index.js
```

2. 检查端口是否被占用
```bash
netstat -tuln | grep 6200
# 或
ss -tuln | grep 6200
```

3. 查看错误日志
```bash
pm2 logs jtfp-server --err --lines 50
```

4. 检查环境变量
```bash
pm2 env jtfp-server
```

### 服务频繁重启

1. 查看重启次数
```bash
pm2 list
```

2. 查看应用日志
```bash
pm2 logs jtfp-server --lines 100
```

3. 检查内存使用
```bash
pm2 monit
```

4. 增加内存限制
```bash
# 编辑 ecosystem.config.js
max_memory_restart: '500M'  # 从 300M 增加到 500M

# 重新加载配置
pm2 reload ecosystem.config.js --update-env
```

### 日志文件过大

1. 检查日志文件大小
```bash
du -h /www/wwwroot/jtfp/logs/pm2-*.log
```

2. 手动轮转日志
```bash
pm2 flush
```

3. 检查日志轮转配置
```bash
pm2 conf pm2-logrotate
```

### 健康检查失败

1. 测试健康检查端点
```bash
curl http://localhost:6200/health
```

2. 检查服务是否运行
```bash
pm2 list
```

3. 检查数据库连接
```bash
curl http://localhost:6200/debug/db
```

4. 重启服务
```bash
pm2 reload jtfp-server
```

## 更新部署

### 更新后端代码

```bash
# 1. 进入项目目录
cd /www/wwwroot/jtfp

# 2. 拉取最新代码
git pull

# 3. 安装依赖（如果 package.json 有变化）
npm install

# 4. 构建
npm run build

# 5. 重载服务（零停机）
pm2 reload ecosystem.config.js --update-env

# 6. 验证服务
curl http://localhost:6200/health
```

### 更新前端代码

```bash
# 1. 构建 Admin 前端
cd /www/wwwroot/jtfp/jintai-property/admin
npm run build
cp -r dist/* /www/wwwroot/jtfp/public/admin/

# 2. 构建 H5 前端
cd /www/wwwroot/jtfp/jintai-property/h5
npm run build
cp -r dist/* /www/wwwroot/jtfp/public/h5/

# 3. 验证
ls -la /www/wwwroot/jtfp/public/admin/index.html
ls -la /www/wwwroot/jtfp/public/h5/index.html
```

### 快速重启

使用重启脚本：
```bash
/www/wwwroot/jtfp/scripts/restart_service.sh
```

## 性能优化

### Cluster 模式

当前配置使用 2 个实例，可根据 CPU 核心数调整：

```javascript
// ecosystem.config.js
instances: 2,  // 或使用 'max' 自动匹配 CPU 核心数
```

### 内存管理

监控内存使用，必要时调整限制：

```bash
# 查看内存使用
pm2 monit

# 调整内存限制
# 编辑 ecosystem.config.js
max_memory_restart: '500M'
```

### 零停机重启

使用 reload 而非 restart：

```bash
# reload 会逐个重启实例，不中断服务
pm2 reload jtfp-server

# restart 会同时重启所有实例
pm2 restart jtfp-server
```

## 监控告警

### 可选：配置告警邮件

编辑 `/www/wwwroot/jtfp/scripts/pm2-monitor.sh`：

```bash
ALERT_EMAIL="your-email@example.com"
```

安装邮件工具：
```bash
apt-get install mailutils
```

### PM2 Plus（可选）

PM2 Plus 提供高级监控功能：

```bash
# 注册并获取 key
pm2 link <secret_key> <public_key>
```

访问：https://app.pm2.io/

## 备份和恢复

### 备份 PM2 配置

```bash
# 保存当前进程列表
pm2 save

# 备份文件位置
/root/.pm2/dump.pm2
```

### 恢复 PM2 进程

```bash
# 恢复保存的进程列表
pm2 resurrect
```

## 最佳实践

1. **定期检查服务状态**：每天运行 `check-services.sh` 检查服务健康
2. **监控日志文件**：定期检查日志大小和错误日志
3. **使用 reload 更新**：使用 `pm2 reload` 实现零停机更新
4. **保持配置同步**：修改配置后及时 `pm2 save`
5. **定期备份**：备份 ecosystem.config.js 和数据库
6. **监控资源使用**：使用 `pm2 monit` 监控 CPU 和内存
7. **设置告警**：配置监控脚本和告警通知
8. **文档更新**：记录每次重要变更

## 相关文档

- [PM2 官方文档](https://pm2.keymetrics.io/)
- [PM2 Cluster 模式](https://pm2.keymetrics.io/docs/usage/cluster-mode/)
- [PM2 日志管理](https://pm2.keymetrics.io/docs/usage/log-management/)
- [项目部署指南](./DEPLOYMENT_GUIDE.md)

## 联系支持

如遇到问题，请：
1. 查看本文档的故障排查部分
2. 运行 `check-services.sh` 获取详细状态
3. 查看应用日志：`pm2 logs jtfp-server`
4. 联系技术支持

---

最后更新：2026-02-03
