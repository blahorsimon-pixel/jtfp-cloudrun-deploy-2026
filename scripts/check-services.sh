#!/bin/bash
# 服务健康检查脚本
# 功能：全面检查PM2服务、端口、健康检查端点、前端静态文件等

set -e

# 配置
PROJECT_ROOT="/www/wwwroot/jtfp"
APP_NAME="jtfp-server"
PORT=6200
HEALTH_URL="http://localhost:${PORT}/health"

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查结果统计
PASS_COUNT=0
FAIL_COUNT=0
WARN_COUNT=0

# 打印函数
print_header() {
    echo ""
    echo "=========================================="
    echo "$1"
    echo "=========================================="
}

print_pass() {
    echo -e "${GREEN}✅ $1${NC}"
    ((PASS_COUNT++))
}

print_fail() {
    echo -e "${RED}❌ $1${NC}"
    ((FAIL_COUNT++))
}

print_warn() {
    echo -e "${YELLOW}⚠️  $1${NC}"
    ((WARN_COUNT++))
}

print_info() {
    echo "ℹ️  $1"
}

# 1. 检查PM2守护进程
check_pm2_daemon() {
    print_header "1. PM2守护进程检查"
    
    if command -v pm2 &> /dev/null; then
        print_pass "PM2已安装"
        
        if pm2 ping &> /dev/null; then
            print_pass "PM2守护进程运行正常"
        else
            print_fail "PM2守护进程未运行"
            return 1
        fi
    else
        print_fail "PM2未安装"
        return 1
    fi
}

# 2. 检查PM2服务状态
check_pm2_service() {
    print_header "2. PM2服务状态检查"
    
    if ! pm2 describe "$APP_NAME" &> /dev/null; then
        print_fail "服务 $APP_NAME 未找到"
        return 1
    fi
    
    # 获取服务信息
    local status_info=$(pm2 jlist 2>/dev/null)
    local online_count=$(echo "$status_info" | jq "[.[] | select(.name==\"$APP_NAME\" and .pm2_env.status==\"online\")] | length" 2>/dev/null)
    local total_count=$(echo "$status_info" | jq "[.[] | select(.name==\"$APP_NAME\")] | length" 2>/dev/null)
    
    print_info "服务名称: $APP_NAME"
    print_info "实例数量: $total_count"
    print_info "在线实例: $online_count"
    
    if [ "$online_count" -eq "$total_count" ] && [ "$total_count" -gt 0 ]; then
        print_pass "所有实例运行正常 ($online_count/$total_count)"
    elif [ "$online_count" -gt 0 ]; then
        print_warn "部分实例异常 ($online_count/$total_count)"
    else
        print_fail "所有实例停止"
        return 1
    fi
    
    # 检查重启次数
    local restart_sum=$(echo "$status_info" | jq "[.[] | select(.name==\"$APP_NAME\") | .pm2_env.restart_time] | add" 2>/dev/null)
    print_info "累计重启次数: $restart_sum"
    
    if [ "$restart_sum" -gt 50 ]; then
        print_warn "重启次数较多，请检查应用日志"
    fi
    
    # 检查运行时长
    local uptime=$(pm2 jlist 2>/dev/null | jq -r ".[] | select(.name==\"$APP_NAME\") | .pm2_env.pm_uptime" | head -1)
    if [ -n "$uptime" ]; then
        local uptime_seconds=$(( ($(date +%s) - $uptime / 1000) ))
        local uptime_human=$(printf '%dd %dh %dm' $((uptime_seconds/86400)) $((uptime_seconds%86400/3600)) $((uptime_seconds%3600/60)))
        print_info "运行时长: $uptime_human"
    fi
}

# 3. 检查端口监听
check_port() {
    print_header "3. 端口监听检查"
    
    if netstat -tuln 2>/dev/null | grep -q ":${PORT}" || ss -tuln 2>/dev/null | grep -q ":${PORT}"; then
        print_pass "端口 $PORT 正在监听"
        
        # 显示监听信息
        local listen_info=$(ss -tuln 2>/dev/null | grep ":${PORT}" | head -1 || netstat -tuln 2>/dev/null | grep ":${PORT}" | head -1)
        print_info "监听信息: $listen_info"
    else
        print_fail "端口 $PORT 未监听"
        return 1
    fi
}

# 4. 检查健康检查端点
check_health_endpoint() {
    print_header "4. 健康检查端点"
    
    local response=$(curl -s -o /dev/null -w "%{http_code}" "$HEALTH_URL" 2>/dev/null)
    
    if [ "$response" = "200" ]; then
        print_pass "健康检查通过 (HTTP $response)"
        
        local health_data=$(curl -s "$HEALTH_URL" 2>/dev/null)
        print_info "响应内容: $health_data"
    else
        print_fail "健康检查失败 (HTTP $response)"
        return 1
    fi
}

# 5. 检查前端静态文件
check_frontend_files() {
    print_header "5. 前端静态文件检查"
    
    # 检查Admin前端
    if [ -f "$PROJECT_ROOT/public/admin/index.html" ]; then
        print_pass "Admin前端构建产物存在"
    else
        print_fail "Admin前端构建产物缺失"
    fi
    
    # 检查H5前端
    if [ -f "$PROJECT_ROOT/public/h5/index.html" ]; then
        print_pass "H5前端构建产物存在"
    else
        print_fail "H5前端构建产物缺失"
    fi
    
    # 检查上传目录
    if [ -d "$PROJECT_ROOT/public/uploads" ]; then
        local upload_count=$(find "$PROJECT_ROOT/public/uploads" -type f 2>/dev/null | wc -l)
        print_pass "上传目录存在 ($upload_count 个文件)"
    else
        print_warn "上传目录不存在"
    fi
}

# 6. 检查日志文件
check_logs() {
    print_header "6. 日志文件检查"
    
    local log_dir="$PROJECT_ROOT/logs"
    
    if [ -d "$log_dir" ]; then
        print_pass "日志目录存在"
        
        # 检查日志文件大小
        local err_log="$log_dir/pm2-err.log"
        local out_log="$log_dir/pm2-out.log"
        
        if [ -f "$err_log" ]; then
            local err_size=$(du -h "$err_log" | cut -f1)
            print_info "错误日志大小: $err_size"
            
            # 警告大文件
            local err_size_mb=$(du -m "$err_log" | cut -f1)
            if [ "$err_size_mb" -gt 100 ]; then
                print_warn "错误日志文件较大 ($err_size)，建议配置日志轮转"
            fi
        fi
        
        if [ -f "$out_log" ]; then
            local out_size=$(du -h "$out_log" | cut -f1)
            print_info "输出日志大小: $out_size"
            
            local out_size_mb=$(du -m "$out_log" | cut -f1)
            if [ "$out_size_mb" -gt 100 ]; then
                print_warn "输出日志文件较大 ($out_size)，建议配置日志轮转"
            fi
        fi
    else
        print_warn "日志目录不存在"
    fi
}

# 7. 检查数据库连接
check_database() {
    print_header "7. 数据库连接检查"
    
    local db_check_url="http://localhost:${PORT}/debug/db"
    local db_response=$(curl -s "$db_check_url" 2>/dev/null)
    
    if echo "$db_response" | grep -q '"ok":true'; then
        print_pass "数据库连接正常"
        print_info "数据库信息: $(echo "$db_response" | jq -r '.config.database + "@" + .config.host + ":" + .config.port' 2>/dev/null || echo "N/A")"
    else
        print_fail "数据库连接异常"
        print_info "错误信息: $(echo "$db_response" | jq -r '.error' 2>/dev/null || echo "$db_response")"
    fi
}

# 8. 检查PM2开机自启
check_pm2_startup() {
    print_header "8. PM2开机自启检查"
    
    if systemctl is-enabled pm2-root &>/dev/null; then
        print_pass "PM2开机自启已启用"
    else
        print_warn "PM2开机自启未启用，运行: pm2 startup"
    fi
    
    # 检查PM2配置是否已保存
    if [ -f "/root/.pm2/dump.pm2" ]; then
        print_pass "PM2配置已保存"
    else
        print_warn "PM2配置未保存，运行: pm2 save"
    fi
}

# 9. 系统资源检查
check_system_resources() {
    print_header "9. 系统资源检查"
    
    # 检查内存使用
    local mem_info=$(free -h | grep Mem)
    local mem_used=$(echo "$mem_info" | awk '{print $3}')
    local mem_total=$(echo "$mem_info" | awk '{print $2}')
    print_info "内存使用: $mem_used / $mem_total"
    
    # 检查磁盘使用
    local disk_usage=$(df -h "$PROJECT_ROOT" | tail -1 | awk '{print $5}')
    print_info "磁盘使用: $disk_usage"
    
    local disk_percent=$(echo "$disk_usage" | sed 's/%//')
    if [ "$disk_percent" -gt 90 ]; then
        print_warn "磁盘使用率较高 ($disk_usage)"
    else
        print_pass "磁盘空间充足"
    fi
    
    # 检查CPU负载
    local load_avg=$(uptime | awk -F'load average:' '{print $2}')
    print_info "系统负载:$load_avg"
}

# 主函数
main() {
    echo ""
    echo "=========================================="
    echo "      服务健康检查报告"
    echo "      时间: $(date '+%Y-%m-%d %H:%M:%S')"
    echo "=========================================="
    
    check_pm2_daemon
    check_pm2_service
    check_port
    check_health_endpoint
    check_frontend_files
    check_logs
    check_database
    check_pm2_startup
    check_system_resources
    
    # 输出总结
    print_header "检查总结"
    echo -e "${GREEN}通过: $PASS_COUNT${NC}"
    echo -e "${YELLOW}警告: $WARN_COUNT${NC}"
    echo -e "${RED}失败: $FAIL_COUNT${NC}"
    echo ""
    
    if [ $FAIL_COUNT -eq 0 ]; then
        echo -e "${GREEN}🎉 所有关键检查通过！${NC}"
        return 0
    else
        echo -e "${RED}⚠️  发现 $FAIL_COUNT 个失败项，请及时处理${NC}"
        return 1
    fi
}

# 运行检查
main
