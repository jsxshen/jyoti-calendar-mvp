# Batch create GitHub Issues for 印度占星个人星象日历 MVP
# Prerequisites: GitHub CLI (gh) installed and authenticated
#
# Usage:
#   cd C:\path\to\your\repo
#   powershell -ExecutionPolicy Bypass -File docs\exports\create-github-issues.ps1
#   powershell -ExecutionPolicy Bypass -File docs\exports\create-github-issues.ps1 -DryRun
#   powershell -ExecutionPolicy Bypass -File docs\exports\create-github-issues.ps1 -Repo "owner/repo"

param(
    [switch]$DryRun,
    [string]$Repo = ""
)

$ErrorActionPreference = "Stop"

function Get-RepoFlag {
    if ($Repo) { return @("--repo", $Repo) }
    return @()
}

function Get-ApiRepoPath {
    if ($Repo) { return "repos/$Repo" }
    return "repos/{owner}/{repo}"
}

function Invoke-Gh {
    param([string[]]$GhArgs)
    $cmd = "gh " + ($GhArgs -join " ")
    if ($DryRun) {
        Write-Host "[dry-run] $cmd" -ForegroundColor Yellow
        return
    }
    & gh @GhArgs
    if ($LASTEXITCODE -ne 0) { throw "Command failed: $cmd" }
}

# UTF-8 for gh output with Chinese milestone titles
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

function Ensure-Label {
    param([string]$Name, [string]$Color = "0E8A16")
    if ($DryRun) {
        Write-Host "[dry-run] gh label create $Name" -ForegroundColor Yellow
        return
    }
    $repoFlag = Get-RepoFlag
    $prevEap = $ErrorActionPreference
    $ErrorActionPreference = "SilentlyContinue"
    cmd /c "gh label create `"$Name`" --color $Color $($repoFlag -join ' ') 2>nul"
    $ErrorActionPreference = $prevEap
}

function Ensure-Milestone {
    param([string]$Title, [string]$Description)
    if ($DryRun) {
        Write-Host "[dry-run] create milestone: $Title" -ForegroundColor Yellow
        return
    }
    $apiPath = "$(Get-ApiRepoPath)/milestones"
    $prevEap = $ErrorActionPreference
    $ErrorActionPreference = "SilentlyContinue"
    $existingTitles = @(& gh api $apiPath --jq ".[].title" 2>$null)
    $ErrorActionPreference = $prevEap
    if ($existingTitles -contains $Title) { return }
    $ErrorActionPreference = "SilentlyContinue"
    & gh api $apiPath -f "title=$Title" -f "description=$Description" 2>&1 | Out-Null
    $ErrorActionPreference = "Stop"
}

function Test-IssueExists {
    param([string]$Id)
    $repoFlag = Get-RepoFlag
    if (-not $repoFlag) { return $false }
    $prevEap = $ErrorActionPreference
    $ErrorActionPreference = "SilentlyContinue"
    $count = & gh issue list @repoFlag --search "in:title `"[$Id]`"" --json number --jq "length" 2>$null
    $ErrorActionPreference = $prevEap
    return ([int]$count -gt 0)
}

function New-TaskIssue {
    param(
        [string]$Id,
        [string]$Title,
        [string]$Body,
        [string[]]$Labels,
        [string]$Milestone
    )
    if (Test-IssueExists -Id $Id) {
        Write-Host "  Skip $Id (already exists)" -ForegroundColor DarkGray
        return $false
    }
    $ghArgs = @(
        "issue", "create",
        "--title", "[$Id] $Title",
        "--body", $Body,
        "--milestone", $Milestone
    )
    foreach ($label in $Labels) {
        $ghArgs += @("--label", $label)
    }
    $ghArgs += Get-RepoFlag
    Invoke-Gh -GhArgs $ghArgs
    return $true
}

Write-Host "==> Creating labels (skip if exists)..." -ForegroundColor Cyan
$labels = @(
    "sprint-0","sprint-1","sprint-2","sprint-3","sprint-4","sprint-5","sprint-6","sprint-7","sprint-8",
    "setup","frontend","backend","supabase","auth","database","calendar","pdf","profile","astrology",
    "analytics","deploy","qa",
    "epic-s0-init","epic-s1-auth","epic-s2-calendar","epic-s3-pdf","epic-s4-profile",
    "epic-s5-chart","epic-s6-my-calendar","epic-s7-analytics","epic-s8-launch"
)
$repoFlag = Get-RepoFlag
$existingLabels = @()
try {
    $existingLabels = @(& gh label list @repoFlag --limit 200 --json name --jq ".[].name")
} catch { }
foreach ($l in $labels) {
    if ($existingLabels -contains $l) { continue }
    Ensure-Label $l
}

Write-Host "==> Creating milestones..." -ForegroundColor Cyan
$milestones = [ordered]@{
    "Sprint 0: 项目初始化" = "Next.js + Supabase + PostHog 基础搭建"
    "Sprint 1: 用户系统" = "邮箱登录 + 会话 + 账户页"
    "Sprint 2: 公共星象日历" = "events 数据 + /calendar + 首页今日星象"
    "Sprint 3: PDF 导出" = "2026 年历 PDF 生成与下载"
    "Sprint 4: 出生资料" = "profiles 表 + /profile + geocoding"
    "Sprint 5: 个人星盘" = "Swiss Ephemeris + /chart"
    "Sprint 6: 个人星象日历" = "/my-calendar + 7 天预览"
    "Sprint 7: 数据后台" = "PostHog 核心指标看板"
    "Sprint 8: 上线" = "SEO + Vercel + Sentry + MVP 验收"
}
foreach ($kv in $milestones.GetEnumerator()) {
    Ensure-Milestone $kv.Key $kv.Value
}

Write-Host "==> Creating 40 issues..." -ForegroundColor Cyan

$tasks = @(
    @{ Id="Task-001"; Title="创建 Next.js 项目"; Milestone="Sprint 0: 项目初始化"; Labels=@("setup","frontend","sprint-0","epic-s0-init"); Body=@"
Sprint: Sprint 0 | Estimate: 1h | Depends on: -

## 验收标准
- [ ] npm run dev 可启动
- [ ] 首页可访问，无 TS 报错
- [ ] Tailwind 样式生效
"@ },
    @{ Id="Task-002"; Title="配置 Shadcn UI"; Milestone="Sprint 0: 项目初始化"; Labels=@("setup","frontend","sprint-0","epic-s0-init"); Body=@"
Estimate: 1.5h | Depends on: Task-001

## 验收标准
- [ ] 5 个组件可正常使用
- [ ] 移动端基础响应式正常
"@ },
    @{ Id="Task-003"; Title="配置 Supabase"; Milestone="Sprint 0: 项目初始化"; Labels=@("setup","supabase","backend","sprint-0","epic-s0-init"); Body=@"
Estimate: 1.5h | Depends on: Task-001

## 验收标准
- [ ] 本地可连接数据库
- [ ] /api/health 返回 ok
"@ },
    @{ Id="Task-004"; Title="配置 PostHog"; Milestone="Sprint 0: 项目初始化"; Labels=@("setup","analytics","sprint-0","epic-s0-init"); Body=@"
Estimate: 1h | Depends on: Task-001

## 验收标准
- [ ] 后台可看到访问记录
"@ },
    @{ Id="Task-005"; Title="创建登录页面 /login"; Milestone="Sprint 1: 用户系统"; Labels=@("auth","frontend","sprint-1","epic-s1-auth"); Body=@"
Estimate: 2h | Depends on: Task-003

## 验收标准
- [ ] 成功发送验证码
- [ ] 验证码正确可登录
"@ },
    @{ Id="Task-006"; Title="用户登录状态与会话"; Milestone="Sprint 1: 用户系统"; Labels=@("auth","backend","sprint-1","epic-s1-auth"); Body=@"
Estimate: 1.5h | Depends on: Task-005

## 验收标准
- [ ] 刷新页面不退出
- [ ] 受保护路由需登录
"@ },
    @{ Id="Task-007"; Title="用户中心 /account"; Milestone="Sprint 1: 用户系统"; Labels=@("auth","frontend","sprint-1","epic-s1-auth"); Body=@"
Estimate: 1h | Depends on: Task-006

## 验收标准
- [ ] 用户可查看账户信息
"@ },
    @{ Id="Task-008"; Title="创建 events 星象数据表"; Milestone="Sprint 2: 公共星象日历"; Labels=@("database","supabase","sprint-2","epic-s2-calendar"); Body=@"
Estimate: 1h | Depends on: Task-003

## 验收标准
- [ ] 成功创建数据表
"@ },
    @{ Id="Task-009"; Title="导入 2026 全年星象数据"; Milestone="Sprint 2: 公共星象日历"; Labels=@("database","astrology","sprint-2","epic-s2-calendar"); Body=@"
Estimate: 3h | Depends on: Task-008

## 验收标准
- [ ] 数据库存在全年数据
"@ },
    @{ Id="Task-010"; Title="MonthCalendar 月历组件"; Milestone="Sprint 2: 公共星象日历"; Labels=@("frontend","calendar","sprint-2","epic-s2-calendar"); Body=@"
Estimate: 2h | Depends on: Task-009

## 验收标准
- [ ] 正确显示月历
"@ },
    @{ Id="Task-011"; Title="年历页面 /calendar"; Milestone="Sprint 2: 公共星象日历"; Labels=@("frontend","calendar","sprint-2","epic-s2-calendar"); Body=@"
Estimate: 3h | Depends on: Task-010

## 验收标准
- [ ] 用户可浏览全年
"@ },
    @{ Id="Task-012"; Title="首页今日星象模块"; Milestone="Sprint 2: 公共星象日历"; Labels=@("frontend","calendar","sprint-2","epic-s2-calendar"); Body=@"
Estimate: 1.5h | Depends on: Task-009

## 验收标准
- [ ] 自动显示当天数据
"@ },
    @{ Id="Task-013"; Title="PDF 模板（封面+说明）"; Milestone="Sprint 3: PDF 导出"; Labels=@("pdf","backend","sprint-3","epic-s3-pdf"); Body=@"
Estimate: 2h | Depends on: Task-009

## 验收标准
- [ ] 成功生成 PDF
"@ },
    @{ Id="Task-014"; Title="月历 PDF（全年+逆行+食）"; Milestone="Sprint 3: PDF 导出"; Labels=@("pdf","backend","sprint-3","epic-s3-pdf"); Body=@"
Estimate: 2h | Depends on: Task-013

## 验收标准
- [ ] 包含 12 个月
"@ },
    @{ Id="Task-015"; Title="PDF 下载 /calendar/export"; Milestone="Sprint 3: PDF 导出"; Labels=@("pdf","frontend","sprint-3","epic-s3-pdf"); Body=@"
Estimate: 1h | Depends on: Task-014

## 验收标准
- [ ] 浏览器正常下载
"@ },
    @{ Id="Task-016"; Title="PDF 下载埋点 pdf_downloaded"; Milestone="Sprint 3: PDF 导出"; Labels=@("analytics","sprint-3","epic-s3-pdf"); Body=@"
Estimate: 0.5h | Depends on: Task-015

## 验收标准
- [ ] PostHog 记录成功
"@ },
    @{ Id="Task-017"; Title="创建 profiles 表"; Milestone="Sprint 4: 出生资料"; Labels=@("database","supabase","sprint-4","epic-s4-profile"); Body=@"
Estimate: 1h | Depends on: Task-003

## 验收标准
- [ ] 数据库创建成功
"@ },
    @{ Id="Task-018"; Title="出生资料页面 /profile"; Milestone="Sprint 4: 出生资料"; Labels=@("frontend","profile","sprint-4","epic-s4-profile"); Body=@"
Estimate: 2h | Depends on: Task-017

## 验收标准
- [ ] 可保存
"@ },
    @{ Id="Task-019"; Title="地址搜索与坐标自动填充"; Milestone="Sprint 4: 出生资料"; Labels=@("frontend","profile","sprint-4","epic-s4-profile"); Body=@"
Estimate: 2h | Depends on: Task-018

## 验收标准
- [ ] 自动填充
"@ },
    @{ Id="Task-020"; Title="资料完成埋点 profile_completed"; Milestone="Sprint 4: 出生资料"; Labels=@("analytics","sprint-4","epic-s4-profile"); Body=@"
Estimate: 0.5h | Depends on: Task-018

## 验收标准
- [ ] 后台统计正常
"@ },
    @{ Id="Task-021"; Title="集成 Swiss Ephemeris"; Milestone="Sprint 5: 个人星盘"; Labels=@("astrology","backend","sprint-5","epic-s5-chart"); Body=@"
Estimate: 6h | Depends on: Task-018

## 验收标准
- [ ] 返回星体位置
"@ },
    @{ Id="Task-022"; Title="创建 charts 表"; Milestone="Sprint 5: 个人星盘"; Labels=@("database","supabase","sprint-5","epic-s5-chart"); Body=@"
Estimate: 0.5h | Depends on: Task-017

## 验收标准
- [ ] 保存成功
"@ },
    @{ Id="Task-023"; Title="生成个人星盘逻辑"; Milestone="Sprint 5: 个人星盘"; Labels=@("astrology","backend","sprint-5","epic-s5-chart"); Body=@"
Estimate: 2h | Depends on: Task-021, Task-022

## 验收标准
- [ ] 成功生成
"@ },
    @{ Id="Task-024"; Title="星盘展示页面 /chart"; Milestone="Sprint 5: 个人星盘"; Labels=@("frontend","astrology","sprint-5","epic-s5-chart"); Body=@"
Estimate: 4h | Depends on: Task-023

## 验收标准
- [ ] 显示正确
"@ },
    @{ Id="Task-025"; Title="星盘生成埋点 chart_generated"; Milestone="Sprint 5: 个人星盘"; Labels=@("analytics","sprint-5","epic-s5-chart"); Body=@"
Estimate: 0.5h | Depends on: Task-023

## 验收标准
- [ ] 统计成功
"@ },
    @{ Id="Task-026"; Title="月亮行运计算"; Milestone="Sprint 6: 个人星象日历"; Labels=@("astrology","backend","sprint-6","epic-s6-my-calendar"); Body=@"
Estimate: 3h | Depends on: Task-021, Task-023

## 验收标准
- [ ] 返回宫位
"@ },
    @{ Id="Task-027"; Title="宫位映射规则与文案模板"; Milestone="Sprint 6: 个人星象日历"; Labels=@("astrology","backend","sprint-6","epic-s6-my-calendar"); Body=@"
Estimate: 2h | Depends on: Task-026

## 验收标准
- [ ] 正确输出主题
"@ },
    @{ Id="Task-028"; Title="个人日历 /my-calendar 今日主题"; Milestone="Sprint 6: 个人星象日历"; Labels=@("frontend","calendar","sprint-6","epic-s6-my-calendar"); Body=@"
Estimate: 2h | Depends on: Task-027

## 验收标准
- [ ] 正常显示
"@ },
    @{ Id="Task-029"; Title="未来 7 天预览"; Milestone="Sprint 6: 个人星象日历"; Labels=@("frontend","calendar","sprint-6","epic-s6-my-calendar"); Body=@"
Estimate: 1.5h | Depends on: Task-028

## 验收标准
- [ ] 正确显示
"@ },
    @{ Id="Task-030"; Title="日历打开埋点 calendar_opened"; Milestone="Sprint 6: 个人星象日历"; Labels=@("analytics","sprint-6","epic-s6-my-calendar"); Body=@"
Estimate: 0.5h | Depends on: Task-028

## 验收标准
- [ ] 后台统计正常
"@ },
    @{ Id="Task-031"; Title="注册人数统计看板"; Milestone="Sprint 7: 数据后台"; Labels=@("analytics","sprint-7","epic-s7-analytics"); Body=@"
Estimate: 0.5h | Depends on: Task-004

## 验收标准
- [ ] 后台可查看
"@ },
    @{ Id="Task-032"; Title="资料填写率看板"; Milestone="Sprint 7: 数据后台"; Labels=@("analytics","sprint-7","epic-s7-analytics"); Body=@"
Estimate: 0.5h | Depends on: Task-020

## 验收标准
- [ ] 显示百分比
"@ },
    @{ Id="Task-033"; Title="星盘生成率看板"; Milestone="Sprint 7: 数据后台"; Labels=@("analytics","sprint-7","epic-s7-analytics"); Body=@"
Estimate: 0.5h | Depends on: Task-025

## 验收标准
- [ ] 显示百分比
"@ },
    @{ Id="Task-034"; Title="D1 留存看板"; Milestone="Sprint 7: 数据后台"; Labels=@("analytics","sprint-7","epic-s7-analytics"); Body=@"
Estimate: 0.5h | Depends on: Task-004

## 验收标准
- [ ] 自动统计
"@ },
    @{ Id="Task-035"; Title="D7 留存看板"; Milestone="Sprint 7: 数据后台"; Labels=@("analytics","sprint-7","epic-s7-analytics"); Body=@"
Estimate: 0.5h | Depends on: Task-034

## 验收标准
- [ ] 自动统计
"@ },
    @{ Id="Task-036"; Title="平均打开次数看板"; Milestone="Sprint 7: 数据后台"; Labels=@("analytics","sprint-7","epic-s7-analytics"); Body=@"
Estimate: 0.5h | Depends on: Task-030

## 验收标准
- [ ] 自动统计
"@ },
    @{ Id="Task-037"; Title="SEO 配置"; Milestone="Sprint 8: 上线"; Labels=@("frontend","sprint-8","epic-s8-launch"); Body=@"
Estimate: 1h | Depends on: Task-012

## 验收标准
- [ ] SEO 正常
"@ },
    @{ Id="Task-038"; Title="部署 Vercel 生产环境"; Milestone="Sprint 8: 上线"; Labels=@("deploy","sprint-8","epic-s8-launch"); Body=@"
Estimate: 2h | Depends on: Task-037

## 验收标准
- [ ] 正式域名可访问
"@ },
    @{ Id="Task-039"; Title="接入 Sentry 错误监控"; Milestone="Sprint 8: 上线"; Labels=@("deploy","sprint-8","epic-s8-launch"); Body=@"
Estimate: 1h | Depends on: Task-038

## 验收标准
- [ ] 错误可追踪
"@ },
    @{ Id="Task-040"; Title="MVP 验收测试"; Milestone="Sprint 8: 上线"; Labels=@("qa","sprint-8","epic-s8-launch"); Body=@"
Estimate: 2h | Depends on: Task-038

## 验收标准
- [ ] 注册、PDF、profile、chart、my-calendar、埋点全部通过
"@ }
)

foreach ($task in $tasks) {
    $created = New-TaskIssue -Id $task.Id -Title $task.Title -Body $task.Body.Trim() -Labels $task.Labels -Milestone $task.Milestone
    if ($created) { Write-Host "  Created $($task.Id)" -ForegroundColor Green }
}

Write-Host ""
Write-Host "Done! 40 issues created across 9 milestones." -ForegroundColor Green
if ($DryRun) { Write-Host "(Dry run — no issues were actually created.)" -ForegroundColor Yellow }
