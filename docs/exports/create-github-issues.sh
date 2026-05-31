#!/usr/bin/env bash
# Batch create GitHub Issues for 印度占星个人星象日历 MVP
# Prerequisites: gh CLI installed and authenticated (gh auth login)
#
# Usage:
#   cd /path/to/your/repo
#   bash docs/exports/create-github-issues.sh
#   bash docs/exports/create-github-issues.sh --dry-run
#
# Options:
#   --dry-run   Print commands without executing
#   --repo OWNER/REPO   Override repo (default: current directory remote)

set -euo pipefail

DRY_RUN=false
REPO_FLAG=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run) DRY_RUN=true; shift ;;
    --repo) REPO_FLAG="--repo $2"; shift 2 ;;
    *) echo "Unknown option: $1"; exit 1 ;;
  esac
done

run() {
  if [[ "$DRY_RUN" == "true" ]]; then
    echo "[dry-run] $*"
  else
    eval "$@"
  fi
}

echo "==> Creating labels..."
for label in "sprint-0" "sprint-1" "sprint-2" "sprint-3" "sprint-4" "sprint-5" "sprint-6" "sprint-7" "sprint-8" \
  "setup" "frontend" "backend" "supabase" "auth" "database" "calendar" "pdf" "profile" "astrology" \
  "analytics" "deploy" "qa" "epic:项目初始化" "epic:用户系统" "epic:公共星象日历" "epic:PDF导出" \
  "epic:出生资料" "epic:个人星盘" "epic:个人星象日历" "epic:数据后台" "epic:上线"; do
  run "gh label create \"$label\" $REPO_FLAG 2>/dev/null || true"
done

echo "==> Creating milestones..."
declare -A MILESTONES=(
  ["Sprint 0: 项目初始化"]="Next.js + Supabase + PostHog 基础搭建"
  ["Sprint 1: 用户系统"]="邮箱登录 + 会话 + 账户页"
  ["Sprint 2: 公共星象日历"]="events 数据 + /calendar + 首页今日星象"
  ["Sprint 3: PDF 导出"]="2026 年历 PDF 生成与下载"
  ["Sprint 4: 出生资料"]="profiles 表 + /profile + geocoding"
  ["Sprint 5: 个人星盘"]="Swiss Ephemeris + /chart"
  ["Sprint 6: 个人星象日历"]="/my-calendar + 7 天预览"
  ["Sprint 7: 数据后台"]="PostHog 核心指标看板"
  ["Sprint 8: 上线"]="SEO + Vercel + Sentry + MVP 验收"
)

for title in "${!MILESTONES[@]}"; do
  desc="${MILESTONES[$title]}"
  run "gh api repos/{owner}/{repo}/milestones -f title=\"$title\" -f description=\"$desc\" $REPO_FLAG 2>/dev/null || true"
done

create_issue() {
  local id="$1"
  local title="$2"
  local body="$3"
  local labels="$4"
  local milestone="$5"

  local label_args=""
  IFS=',' read -ra LABEL_ARR <<< "$labels"
  for l in "${LABEL_ARR[@]}"; do
    label_args+=" --label \"$l\""
  done

  run "gh issue create --title \"[$id] $title\" --body \"$body\" --milestone \"$milestone\" $label_args $REPO_FLAG"
}

echo "==> Creating issues..."

create_issue "Task-001" "创建 Next.js 项目" \
"Sprint: Sprint 0
Epic: 项目初始化
Estimate: 1h
Depends on: -

## 目标
创建 Next.js 15 + TypeScript + App Router + TailwindCSS 项目骨架。

## 验收标准
- [ ] npm run dev 可启动
- [ ] 首页可访问，无 TS 报错
- [ ] Tailwind 样式生效" \
"setup,frontend,sprint-0,epic:项目初始化" "Sprint 0: 项目初始化"

create_issue "Task-002" "配置 Shadcn UI" \
"Sprint: Sprint 0
Estimate: 1.5h
Depends on: Task-001

## 目标
集成 Button、Card、Input、Dialog、Calendar。

## 验收标准
- [ ] 5 个组件可正常使用
- [ ] 移动端基础响应式正常" \
"setup,frontend,sprint-0,epic:项目初始化" "Sprint 0: 项目初始化"

create_issue "Task-003" "配置 Supabase" \
"Sprint: Sprint 0
Estimate: 1.5h
Depends on: Task-001

## 目标
连接 Supabase Auth + Database，配置 SSR 客户端。

## 验收标准
- [ ] 本地可连接数据库
- [ ] /api/health 返回 ok" \
"setup,supabase,backend,sprint-0,epic:项目初始化" "Sprint 0: 项目初始化"

create_issue "Task-004" "配置 PostHog" \
"Sprint: Sprint 0
Estimate: 1h
Depends on: Task-001

## 目标
接入 PostHog，自动上报 page_view。

## 验收标准
- [ ] 后台可看到访问记录" \
"setup,analytics,sprint-0,epic:项目初始化" "Sprint 0: 项目初始化"

create_issue "Task-005" "创建登录页面 /login" \
"Sprint: Sprint 1
Estimate: 2h
Depends on: Task-003

## 目标
邮箱 OTP 登录页。

## 验收标准
- [ ] 成功发送验证码
- [ ] 验证码正确可登录" \
"auth,frontend,sprint-1,epic:用户系统" "Sprint 1: 用户系统"

create_issue "Task-006" "用户登录状态与会话" \
"Sprint: Sprint 1
Estimate: 1.5h
Depends on: Task-005

## 目标
Session 持久化 + Middleware 路由守卫。

## 验收标准
- [ ] 刷新页面不退出
- [ ] 受保护路由需登录" \
"auth,backend,sprint-1,epic:用户系统" "Sprint 1: 用户系统"

create_issue "Task-007" "用户中心 /account" \
"Sprint: Sprint 1
Estimate: 1h
Depends on: Task-006

## 目标
展示邮箱、注册时间、退出登录。

## 验收标准
- [ ] 用户可查看账户信息" \
"auth,frontend,sprint-1,epic:用户系统" "Sprint 1: 用户系统"

create_issue "Task-008" "创建 events 星象数据表" \
"Sprint: Sprint 2
Estimate: 1h
Depends on: Task-003

## 目标
创建 events 表 + RLS 公开只读。

## 验收标准
- [ ] 成功创建数据表" \
"database,supabase,sprint-2,epic:公共星象日历" "Sprint 2: 公共星象日历"

create_issue "Task-009" "导入 2026 全年星象数据" \
"Sprint: Sprint 2
Estimate: 3h
Depends on: Task-008

## 目标
批量导入 365 天 Panchang（IST）。

## 验收标准
- [ ] 数据库存在全年数据" \
"database,astrology,sprint-2,epic:公共星象日历" "Sprint 2: 公共星象日历"

create_issue "Task-010" "MonthCalendar 月历组件" \
"Sprint: Sprint 2
Estimate: 2h
Depends on: Task-009

## 目标
展示日期、Nakshatra、Tithi。

## 验收标准
- [ ] 正确显示月历" \
"frontend,calendar,sprint-2,epic:公共星象日历" "Sprint 2: 公共星象日历"

create_issue "Task-011" "年历页面 /calendar" \
"Sprint: Sprint 2
Estimate: 3h
Depends on: Task-010

## 目标
年/月/日三视图 + 月份切换。

## 验收标准
- [ ] 用户可浏览全年" \
"frontend,calendar,sprint-2,epic:公共星象日历" "Sprint 2: 公共星象日历"

create_issue "Task-012" "首页今日星象模块" \
"Sprint: Sprint 2
Estimate: 1.5h
Depends on: Task-009

## 目标
首页展示 Nakshatra、Tithi、Yoga、Karana。

## 验收标准
- [ ] 自动显示当天数据" \
"frontend,calendar,sprint-2,epic:公共星象日历" "Sprint 2: 公共星象日历"

create_issue "Task-013" "PDF 模板（封面+说明）" \
"Sprint: Sprint 3
Estimate: 2h
Depends on: Task-009

## 目标
PDF 封面 + 年度说明。

## 验收标准
- [ ] 成功生成 PDF" \
"pdf,backend,sprint-3,epic:PDF导出" "Sprint 3: PDF 导出"

create_issue "Task-014" "月历 PDF（全年+逆行+食）" \
"Sprint: Sprint 3
Estimate: 2h
Depends on: Task-013

## 目标
12 个月 + 逆行表 + 日月食表。

## 验收标准
- [ ] 包含 12 个月" \
"pdf,backend,sprint-3,epic:PDF导出" "Sprint 3: PDF 导出"

create_issue "Task-015" "PDF 下载 /calendar/export" \
"Sprint: Sprint 3
Estimate: 1h
Depends on: Task-014

## 目标
导出 2026 年历按钮 + API。

## 验收标准
- [ ] 浏览器正常下载" \
"pdf,frontend,sprint-3,epic:PDF导出" "Sprint 3: PDF 导出"

create_issue "Task-016" "PDF 下载埋点 pdf_downloaded" \
"Sprint: Sprint 3
Estimate: 0.5h
Depends on: Task-015

## 目标
下载成功触发 pdf_downloaded。

## 验收标准
- [ ] PostHog 记录成功" \
"analytics,sprint-3,epic:PDF导出" "Sprint 3: PDF 导出"

create_issue "Task-017" "创建 profiles 表" \
"Sprint: Sprint 4
Estimate: 1h
Depends on: Task-003

## 目标
profiles 表 + RLS。

## 验收标准
- [ ] 数据库创建成功" \
"database,supabase,sprint-4,epic:出生资料" "Sprint 4: 出生资料"

create_issue "Task-018" "出生资料页面 /profile" \
"Sprint: Sprint 4
Estimate: 2h
Depends on: Task-017

## 目标
表单录入与保存。

## 验收标准
- [ ] 可保存" \
"frontend,profile,sprint-4,epic:出生资料" "Sprint 4: 出生资料"

create_issue "Task-019" "地址搜索与坐标自动填充" \
"Sprint: Sprint 4
Estimate: 2h
Depends on: Task-018

## 目标
Geocoding autocomplete 填充 lat/lng/timezone。

## 验收标准
- [ ] 自动填充" \
"frontend,profile,sprint-4,epic:出生资料" "Sprint 4: 出生资料"

create_issue "Task-020" "资料完成埋点 profile_completed" \
"Sprint: Sprint 4
Estimate: 0.5h
Depends on: Task-018

## 目标
首次完整 profile 触发埋点。

## 验收标准
- [ ] 后台统计正常" \
"analytics,sprint-4,epic:出生资料" "Sprint 4: 出生资料"

create_issue "Task-021" "集成 Swiss Ephemeris" \
"Sprint: Sprint 5
Estimate: 6h
Depends on: Task-018

## 目标
Sidereal 星盘计算引擎封装。

## 验收标准
- [ ] 返回星体位置" \
"astrology,backend,sprint-5,epic:个人星盘" "Sprint 5: 个人星盘"

create_issue "Task-022" "创建 charts 表" \
"Sprint: Sprint 5
Estimate: 0.5h
Depends on: Task-017

## 目标
charts 表 + RLS。

## 验收标准
- [ ] 保存成功" \
"database,supabase,sprint-5,epic:个人星盘" "Sprint 5: 个人星盘"

create_issue "Task-023" "生成个人星盘逻辑" \
"Sprint: Sprint 5
Estimate: 2h
Depends on: Task-021, Task-022

## 目标
计算并 upsert charts。

## 验收标准
- [ ] 成功生成" \
"astrology,backend,sprint-5,epic:个人星盘" "Sprint 5: 个人星盘"

create_issue "Task-024" "星盘展示页面 /chart" \
"Sprint: Sprint 5
Estimate: 4h
Depends on: Task-023

## 目标
/chart 展示 Lagna/Moon/Sun/Nakshatra + D1。

## 验收标准
- [ ] 显示正确" \
"frontend,astrology,sprint-5,epic:个人星盘" "Sprint 5: 个人星盘"

create_issue "Task-025" "星盘生成埋点 chart_generated" \
"Sprint: Sprint 5
Estimate: 0.5h
Depends on: Task-023

## 目标
首次生成触发 chart_generated。

## 验收标准
- [ ] 统计成功" \
"analytics,sprint-5,epic:个人星盘" "Sprint 5: 个人星盘"

create_issue "Task-026" "月亮行运计算" \
"Sprint: Sprint 6
Estimate: 3h
Depends on: Task-021, Task-023

## 目标
计算 transit 月亮宫位。

## 验收标准
- [ ] 返回宫位" \
"astrology,backend,sprint-6,epic:个人星象日历" "Sprint 6: 个人星象日历"

create_issue "Task-027" "宫位映射规则与文案模板" \
"Sprint: Sprint 6
Estimate: 2h
Depends on: Task-026

## 目标
12 宫 theme/suitable/caution 模板。

## 验收标准
- [ ] 正确输出主题" \
"astrology,backend,sprint-6,epic:个人星象日历" "Sprint 6: 个人星象日历"

create_issue "Task-028" "个人日历 /my-calendar 今日主题" \
"Sprint: Sprint 6
Estimate: 2h
Depends on: Task-027

## 目标
今日主题 + 适合事项 + 注意事项。

## 验收标准
- [ ] 正常显示" \
"frontend,calendar,sprint-6,epic:个人星象日历" "Sprint 6: 个人星象日历"

create_issue "Task-029" "未来 7 天预览" \
"Sprint: Sprint 6
Estimate: 1.5h
Depends on: Task-028

## 目标
7 天 transit 预览列表。

## 验收标准
- [ ] 正确显示" \
"frontend,calendar,sprint-6,epic:个人星象日历" "Sprint 6: 个人星象日历"

create_issue "Task-030" "日历打开埋点 calendar_opened" \
"Sprint: Sprint 6
Estimate: 0.5h
Depends on: Task-028

## 目标
打开 /my-calendar 触发埋点。

## 验收标准
- [ ] 后台统计正常" \
"analytics,sprint-6,epic:个人星象日历" "Sprint 6: 个人星象日历"

create_issue "Task-031" "注册人数统计看板" \
"Sprint: Sprint 7
Estimate: 0.5h
Depends on: Task-004

## 目标
PostHog signup 指标。

## 验收标准
- [ ] 后台可查看" \
"analytics,sprint-7,epic:数据后台" "Sprint 7: 数据后台"

create_issue "Task-032" "资料填写率看板" \
"Sprint: Sprint 7
Estimate: 0.5h
Depends on: Task-020

## 目标
profile_completed ÷ signup。

## 验收标准
- [ ] 显示百分比" \
"analytics,sprint-7,epic:数据后台" "Sprint 7: 数据后台"

create_issue "Task-033" "星盘生成率看板" \
"Sprint: Sprint 7
Estimate: 0.5h
Depends on: Task-025

## 目标
chart_generated ÷ signup。

## 验收标准
- [ ] 显示百分比" \
"analytics,sprint-7,epic:数据后台" "Sprint 7: 数据后台"

create_issue "Task-034" "D1 留存看板" \
"Sprint: Sprint 7
Estimate: 0.5h
Depends on: Task-004

## 目标
PostHog Retention D1。

## 验收标准
- [ ] 自动统计" \
"analytics,sprint-7,epic:数据后台" "Sprint 7: 数据后台"

create_issue "Task-035" "D7 留存看板" \
"Sprint: Sprint 7
Estimate: 0.5h
Depends on: Task-034

## 目标
PostHog Retention D7。

## 验收标准
- [ ] 自动统计" \
"analytics,sprint-7,epic:数据后台" "Sprint 7: 数据后台"

create_issue "Task-036" "平均打开次数看板" \
"Sprint: Sprint 7
Estimate: 0.5h
Depends on: Task-030

## 目标
calendar_opened 周均值。

## 验收标准
- [ ] 自动统计" \
"analytics,sprint-7,epic:数据后台" "Sprint 7: 数据后台"

create_issue "Task-037" "SEO 配置" \
"Sprint: Sprint 8
Estimate: 1h
Depends on: Task-012

## 目标
Title/Meta/OG + sitemap。

## 验收标准
- [ ] SEO 正常" \
"frontend,sprint-8,epic:上线" "Sprint 8: 上线"

create_issue "Task-038" "部署 Vercel 生产环境" \
"Sprint: Sprint 8
Estimate: 2h
Depends on: Task-037

## 目标
Vercel 生产部署 + 环境变量。

## 验收标准
- [ ] 正式域名可访问" \
"deploy,sprint-8,epic:上线" "Sprint 8: 上线"

create_issue "Task-039" "接入 Sentry 错误监控" \
"Sprint: Sprint 8
Estimate: 1h
Depends on: Task-038

## 目标
Sentry 客户端+服务端异常上报。

## 验收标准
- [ ] 错误可追踪" \
"deploy,sprint-8,epic:上线" "Sprint 8: 上线"

create_issue "Task-040" "MVP 验收测试" \
"Sprint: Sprint 8
Estimate: 2h
Depends on: Task-038

## 目标
端到端 MVP 验收（8 项）。

## 验收标准
- [ ] 注册、PDF、profile、chart、my-calendar、埋点全部通过" \
"qa,sprint-8,epic:上线" "Sprint 8: 上线"

echo ""
echo "Done! Created 40 issues across 9 milestones."
if [[ "$DRY_RUN" == "true" ]]; then
  echo "(Dry run — no issues were actually created.)"
fi
