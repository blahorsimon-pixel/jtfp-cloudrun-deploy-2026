#!/bin/bash
# PM2服务监控脚本
# 功能：定期检查PM2服务状态，自动重启异常服务，记录监控日志

set -e

# 配置
LOG_DIR="/www/wwwroot/jtfp/logs"
MONITOR_LOG="${LOG_DIR}/pm2-monitor.log"
APP_NAME="jtfp-server"
HEALTH_CHECK_URL="http://localhost:6200/health"
ALERT_EMAIL=""  # 可选：配置告警邮箱

# 创建日志目录
mkdir -p "$LOG_DIR"

# 日志函数
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$MONITOR_LOG"
}

# 检查PM2是否运行
check_pm2_daemon() {
    if ! pm2 ping &>/dev/null; then
        log "❌ PM2守护进程未运行，尝试启动..."
        pm2 resurrect || pm2 start ecosystem.config.js
        sleep 3
        if pm2 ping &>/dev/null; then
            log "✅ PM2守护进程已恢复"
            return 0
        else
            log "❌ PM2守护进程启动失败"
            return 1
        fi
    fi
    return 0
}

# 检查服务状态
check_service_status() {
    local status=$(pm2 jlist | jq -r ".[] | select(.name==\"$APP_NAME\") | .pm2_env.status" 2>/dev/null)
    
    if [ -z "$status" ]; then
        log "❌ 服务 $APP_NAME 未找到"
        return 1
    fi
    
    # 统计实例状态
    local online_count=$(pm2 jlist | jq "[.[] | select(.name==\"$APP_NAME\" and .pm2_env.status==\"online\")] | length" 2>/dev/null)
    local total_count=$(pm2 jlist | jq "[.[] | select(.name==\"$APP_NAME\")] | length" 2>/dev/null)
    
    log "服务状态: $online_count/$total_count 实例在线"
    
    if [ "$online_count" -lt "$total_count" ]; then
        log "⚠️  发现异常实例，尝试重启..."
        pm2 restart "$APP_NAME" --update-env
        sleep 5
        return 2
    fi
    
    return 0
}

# 检查健康检查端点
check_health_endpoint() {
    local response=$(curl -s -o /dev/null -w "%{http_code}" "$HEALTH_CHECK_URL" 2>/dev/null)
    
    if [ "$response" = "200" ]; then
        log "✅ 健康检查通过 (HTTP $response)"
        return 0
    else
        log "❌ 健康检查失败 (HTTP $response)"
        return 1
    fi
}

# 检查内存使用
check_memory_usage() {
    local mem_info=$(pm2 jlist | jq -r ".[] | select(.name==\"$APP_NAME\") | \"\(.monit.memory / 1024 / 1024 | floor)MB\"" 2>/dev/null | head -1)
    
    if [ -n "$mem_info" ]; then
        log "内存使用: $mem_info"
    fi
}

# 检查重启次数
check_restart_count() {
    local restart_count=$(pm2 jlist | jq "[.[] | select(.name==\"$APP_NAME\") | .pm2_env.restart_time] | add" 2>/dev/null)
    
    if [ -n "$restart_count" ] && [ "$restart_count" -gt 50 ]; then
        log "⚠️  警告：服务重启次数较多 ($restart_count)，请检查应用日志"
    fi
}

# 发送告警（可选）
send_alert() {
    local message="$1"
    
    if [ -n "$ALERT_EMAIL" ]; then
        echo "$message" | mail -s "[PM2监控告警] $APP_NAME" "$ALERT_EMAIL" 2>/dev/null || true
    fi
}

# 主监控函数
main() {
    log "========== PM2监控检查开始 =========="
    
    # 1. 检查PM2守护进程
    if ! check_pm2_daemon; then
        send_alert "PM2守护进程启动失败"
        exit 1
    fi
    
    # 2. 检查服务状态
    service_status=0
    check_service_status || service_status=$?
    
    if [ $service_status -eq 1 ]; then
        log "❌ 服务未运行，尝试启动..."
        pm2 start ecosystem.config.js
        sleep 5
        check_service_status || {
            send_alert "服务启动失败"
            exit 1
        }
    fi
    
    # 3. 检查健康检查端点
    if ! check_health_endpoint; then
        log "⚠️  健康检查失败，尝试重启服务..."
        pm2 restart "$APP_NAME" --update-env
        sleep 5
        
        if ! check_health_endpoint; then
            send_alert "服务重启后健康检查仍然失败"
        fi
    fi
    
    # 4. 检查内存使用
    check_memory_usage
    
    # 5. 检查重启次数
    check_restart_count
    
    log "========== PM2监控检查完成 =========="
    log ""
}

# 运行监控
main

# 清理旧日志（保留最近30天）
find "$LOG_DIR" -name "pm2-monitor.log*" -mtime +30 -delete 2>/dev/null || true
