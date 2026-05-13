#!/bin/bash
set -e

cd "$(dirname "$0")"

PORT=${PORT:-12345}
PID_FILE=".next/dev.pid"

check_port() {
  lsof -iTCP:"$PORT" -sTCP:LISTEN -P 2>/dev/null | awk 'NR>1{print $2}' | head -1
}

status() {
  local pid
  pid=$(check_port)
  if [ -n "$pid" ]; then
    local proc
    proc=$(ps -p "$pid" -o comm= 2>/dev/null || echo "next")
    echo -e "\033[32m●\033[0m 运行中  PID: $pid  端口: $PORT  进程: $proc"
  else
    echo -e "\033[31m○\033[0m 未运行"
  fi
}

start() {
  local pid
  pid=$(check_port)
  if [ -n "$pid" ]; then
    echo -e "\033[33m! 已在运行 (PID: $pid)，无需重复启动\033[0m"
    return
  fi
  echo "启动中..."
  nohup npm run dev -- -p "$PORT" > /tmp/next-dev.log 2>&1 &
  local spid=$!
  disown "$spid" 2>/dev/null || true
  echo "$spid" > "$PID_FILE" 2>/dev/null || true
  sleep 5
  if [ -n "$(check_port)" ]; then
    echo -e "\033[32m✓ 启动成功  http://localhost:$PORT\033[0m"
  else
    echo -e "\033[31m✗ 启动失败，查看 /tmp/next-dev.log\033[0m"
  fi
}

stop() {
  local pid
  pid=$(check_port)
  if [ -z "$pid" ]; then
    echo "未运行"
    return
  fi
  kill "$pid" 2>/dev/null && echo -e "\033[33m■ 已停止\033[0m" || echo "停止失败"
}

restart() {
  stop
  sleep 1
  start
}

migrate() {
  echo "运行数据库迁移..."
  npx prisma migrate dev
  echo -e "\033[32m✓ 迁移完成\033[0m"
}

seed() {
  echo "填充种子数据..."
  npx prisma db seed
  echo -e "\033[32m✓ 种子数据已填充\033[0m"
}

menu() {
  echo ""
  echo "========================================"
  echo "           📒 记账系统管理脚本"
  echo "========================================"
  echo ""
  status
  echo ""
  echo "  1) 启动"
  echo "  2) 停止"
  echo "  3) 重启"
  echo "  4) 查看状态"
  echo "  5) 数据库迁移"
  echo "  6) 填充种子数据"
  echo "  0) 退出"
  echo ""
  echo -n "请输入数字: "
  read -r choice
  echo ""
  case "$choice" in
    1) start ;;
    2) stop ;;
    3) restart ;;
    4) status ;;
    5) migrate ;;
    6) seed ;;
    0) echo "bye"; exit 0 ;;
    *) echo -e "\033[31m无效选项\033[0m" ;;
  esac
  echo ""
  echo -n "按回车继续..."
  read -r
  menu
}

if [ -n "$1" ]; then
  case "$1" in
    start) start ;;
    stop) stop ;;
    restart) restart ;;
    status) status ;;
    migrate) migrate ;;
    seed) seed ;;
    *) echo "用法: ./manage.sh [start|stop|restart|status|migrate|seed]" ;;
  esac
else
  menu
fi
