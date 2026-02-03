# PM2持续运行保障方案 - 实施总结

## 实施时间

2026-02-03 23:29

## 实施内容

### ✅ 1. 优化PM2配置 (ecosystem.config.js)

**改进内容**：
- 添加错误处理和重启策略
  - `min_uptime: '10s'` - 最小运行时间，避免频繁重启
  - `max_restarts: 10` - 最大重启次数
  - `restart_delay: 4000` - 重启延迟（毫秒）
  - `kill_timeout: 5000` - 强制杀死进程的超时时间
- 优化日志配置
  - `merge_logs: true` - 合并集群日志
  - `log_type: 'json'` - JSON格式日志
  - 统一日志路径配置

**验证**：
```bash
cd /www/wwwroot/jtfp
pm2 reload ecosystem.config.js --update-env
pm2 describe jtfp-server
```

### ✅ 2. 创建PM2监控脚本 (scripts/pm2-monitor.sh)

**功能**：
- 检查PM2守护进程状态
- 检查服务运行状态
- 自动重启异常实例
- 健康检查端点验证
- 内存使用监控
- 重启次数告警
- 可选的邮件告警

**使用**：
```bash
# 手动运行
/www/wwwroot/jtfp/scripts/pm2-monitor.sh

# 配置定时任务（建议每5分钟执行一次）
crontab -e
# 添加：
*/5 * * * * /www/wwwroot/jtfp/scripts/pm2-monitor.sh >> /www/wwwroot/jtfp/logs/cron-monitor.log 2>&1
```

### ✅ 3. 更新重启脚本 (scripts/restart_service.sh)

**改进内容**：
- 使用PM2管理服务（替代nohup）
- 修正端口配置（6200而非3100）
- 添加构建检查
- 添加健康检查验证
- 显示PM2命令提示

**使用**：
```bash
/www/wwwroot/jtfp/scripts/restart_service.sh
```

### ✅ 4. 构建Admin前端

**操作**：
- 构建Admin前端：`npm run build` (jintai-property/admin)
- 复制到public目录：`public/admin/`
- 验证构建产物存在

**结果**：
- ✅ Admin前端构建产物已就位
- ✅ H5前端构建产物已存在
- ✅ Express服务器可以提供完整的前端静态文件

### ✅ 5. 创建服务检查脚本 (scripts/check-services.sh)

**检查项**：
1. PM2守护进程检查
2. PM2服务状态检查
3. 端口监听检查
4. 健康检查端点
5. 前端静态文件
6. 日志文件
7. 数据库连接
8. PM2开机自启
9. 系统资源使用

**使用**：
```bash
/www/wwwroot/jtfp/scripts/check-services.sh
```

**输出**：
- 彩色输出，清晰易读
- 统计通过/警告/失败数量
- 详细的状态信息

### ✅ 6. 配置PM2日志轮转

**安装模块**：
- 安装pm2-logrotate模块

**配置**：
- `max_size: 50M` - 单个日志文件最大50MB
- `retain: 15` - 保留最近15个日志文件
- `compress: true` - 压缩旧日志文件
- `rotateInterval: 0 0 * * *` - 每天凌晨轮转

**验证**：
```bash
pm2 conf pm2-logrotate
```

### ✅ 7. 创建部署文档 (PM2_DEPLOYMENT.md)

**内容**：
- PM2配置说明
- 常用命令参考
- 日志管理指南
- 开机自启配置
- 监控脚本使用
- 故障排查指南
- 更新部署流程
- 性能优化建议
- 最佳实践

## 当前服务状态

### PM2服务
- ✅ 服务名称：jtfp-server
- ✅ 实例数量：2个（cluster模式）
- ✅ 运行状态：online
- ✅ 端口监听：6200
- ✅ 健康检查：通过 ({"ok":true,"env":"production"})

### 日志轮转
- ✅ pm2-logrotate模块：已安装并运行
- ✅ 配置：50M/15个文件/压缩开启

### 前端静态文件
- ✅ Admin前端：/www/wwwroot/jtfp/public/admin/
- ✅ H5前端：/www/wwwroot/jtfp/public/h5/

### 开机自启
- ✅ systemd服务：pm2-root已启用
- ✅ PM2配置：已保存

## 验证清单

- ✅ PM2服务正常运行（2个实例）
- ✅ 端口6200正常监听
- ✅ 健康检查端点正常响应
- ✅ Admin前端可访问
- ✅ H5前端可访问
- ✅ PM2开机自启正常
- ✅ 日志文件正常写入
- ✅ 日志轮转配置完成
- ✅ 监控脚本已创建
- ✅ 检查脚本已创建
- ✅ 重启脚本已优化
- ✅ 部署文档已完成

## 后续运维建议

### 1. 配置定时监控

```bash
# 编辑crontab
crontab -e

# 添加PM2监控任务（每5分钟）
*/5 * * * * /www/wwwroot/jtfp/scripts/pm2-monitor.sh >> /www/wwwroot/jtfp/logs/cron-monitor.log 2>&1

# 添加服务检查任务（每天凌晨）
0 0 * * * /www/wwwroot/jtfp/scripts/check-services.sh >> /www/wwwroot/jtfp/logs/daily-check.log 2>&1
```

### 2. 定期检查

**每日检查**：
```bash
/www/wwwroot/jtfp/scripts/check-services.sh
```

**每周检查**：
```bash
# 查看服务状态
pm2 status

# 查看日志文件大小
du -h /www/wwwroot/jtfp/logs/

# 查看重启次数
pm2 list
```

### 3. 告警配置（可选）

编辑监控脚本，配置告警邮箱：
```bash
vim /www/wwwroot/jtfp/scripts/pm2-monitor.sh
# 修改：ALERT_EMAIL="your-email@example.com"
```

### 4. 备份配置

定期备份重要配置：
```bash
# 备份PM2配置
pm2 save
cp /root/.pm2/dump.pm2 /www/wwwroot/jtfp/backup/

# 备份ecosystem.config.js
cp /www/wwwroot/jtfp/ecosystem.config.js /www/wwwroot/jtfp/backup/
```

## 常用命令快速参考

### 服务管理
```bash
# 查看状态
pm2 status

# 重载服务（零停机）
cd /www/wwwroot/jtfp && pm2 reload ecosystem.config.js --update-env

# 重启服务
pm2 restart jtfp-server

# 查看日志
pm2 logs jtfp-server

# 实时监控
pm2 monit
```

### 检查和监控
```bash
# 服务健康检查
/www/wwwroot/jtfp/scripts/check-services.sh

# PM2监控
/www/wwwroot/jtfp/scripts/pm2-monitor.sh

# 健康检查端点
curl http://localhost:6200/health

# 数据库检查端点
curl http://localhost:6200/debug/db
```

### 更新部署
```bash
# 快速重启（推荐）
/www/wwwroot/jtfp/scripts/restart_service.sh

# 手动更新
cd /www/wwwroot/jtfp
git pull
npm install
npm run build
pm2 reload ecosystem.config.js --update-env
```

## 访问地址

- **Admin后台**：https://www.jintai.cloud/admin/
- **H5商城**：https://www.jintai.cloud/h5/
- **API健康检查**：http://localhost:6200/health
- **数据库检查**：http://localhost:6200/debug/db

## 文档参考

- [PM2部署文档](./PM2_DEPLOYMENT.md) - 详细的PM2使用和运维指南
- [部署指南](./DEPLOYMENT_GUIDE.md) - 完整部署流程
- [开发指南](./DEVELOPMENT_GUIDE.md) - 开发环境配置

## 成果总结

✅ **后台API服务持续运行保障**
- PM2 cluster模式，2个实例实现高可用
- 自动重启机制，内存超限自动恢复
- 零停机重载，更新不影响服务

✅ **前端服务完整可用**
- Admin前端构建产物完整
- H5前端构建产物完整
- Express静态文件服务正常

✅ **监控和告警机制完善**
- PM2监控脚本自动检测并恢复异常
- 服务检查脚本全面诊断系统健康
- 支持配置邮件告警（可选）

✅ **日志管理规范**
- 日志轮转自动执行，防止磁盘占满
- 保留15天日志，压缩旧文件
- 日志文件统一管理

✅ **运维文档完整**
- 详细的PM2部署和运维文档
- 常用命令参考
- 故障排查指南
- 最佳实践建议

---

**实施完成时间**：2026-02-03 23:31  
**实施状态**：✅ 全部完成  
**服务状态**：✅ 运行正常
