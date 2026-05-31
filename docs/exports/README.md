# 任务清单导出文件

印度占星个人星象日历 MVP — 40 项任务，9 个 Sprint。

## 文件列表

| 文件 | 用途 |
|------|------|
| `linear-jira-import.csv` | 通用 CSV（Linear / Jira 均可参考） |
| `linear-import.csv` | Linear 专用简化格式 |
| `jira-import.csv` | Jira Cloud CSV 导入格式 |
| `create-github-issues.sh` | GitHub Issues 批量创建（Bash / Git Bash / WSL） |
| `create-github-issues.ps1` | GitHub Issues 批量创建（Windows PowerShell） |

---

## Linear 导入

1. 在 Linear 创建 Project：**印度占星个人星象日历 MVP**
2. Settings → Import → CSV
3. 上传 `linear-import.csv`
4. 字段映射：
   - Title → Title
   - Description → Description
   - Priority → Priority（1=Urgent, 2=High, 3=Normal）
   - Labels → Labels
   - Estimate → Estimate
   - Project → Project

或使用 `linear-jira-import.csv` 获得更完整字段（Sprint、Epic、Depends On、Story Points）。

---

## Jira 导入

1. Jira Project → Project settings → Import
2. 选择 **CSV**
3. 上传 `jira-import.csv`
4. 字段映射：
   - Summary → Summary
   - Issue Type → Issue Type
   - Description → Description
   - Priority → Priority
   - Story Points → Story Points
   - Sprint → Sprint（需先创建 Sprint）
   - Epic Name → Epic Link
   - Labels → Labels

**注意：** Jira 导入前需先在项目中创建 Sprint 0–8 和对应 Epic。

---

## GitHub Issues 批量创建

### 前置条件

```powershell
# 安装 GitHub CLI
winget install GitHub.cli

# 登录
gh auth login
```

### Windows（PowerShell）

```powershell
cd C:\path\to\your\repo

# 预览（不实际创建）
powershell -ExecutionPolicy Bypass -File docs\exports\create-github-issues.ps1 -DryRun

# 正式创建（当前 repo）
powershell -ExecutionPolicy Bypass -File docs\exports\create-github-issues.ps1

# 指定 repo
powershell -ExecutionPolicy Bypass -File docs\exports\create-github-issues.ps1 -Repo "your-org/jyoti-calendar-mvp"
```

### Bash / Git Bash / WSL / macOS

```bash
cd /path/to/your/repo

# 预览
bash docs/exports/create-github-issues.sh --dry-run

# 正式创建
bash docs/exports/create-github-issues.sh

# 指定 repo
bash docs/exports/create-github-issues.sh --repo your-org/jyoti-calendar-mvp
```

### 脚本会自动创建

- **31 个 Labels**（sprint-0~8、setup、frontend、epic:* 等）
- **9 个 Milestones**（Sprint 0–8）
- **40 个 Issues**（标题格式 `[Task-XXX] 标题`）

---

## 一键：登录 GitHub + 建仓库 + 创建 Issues

```powershell
cd C:\Users\shenj\Projects\jyoti-calendar-mvp

# 登录 GitHub（浏览器）后自动：建远程仓库、push、创建 40 个 Issues
powershell -ExecutionPolicy Bypass -File docs\exports\setup-github.ps1

# 私有仓库
powershell -ExecutionPolicy Bypass -File docs\exports\setup-github.ps1 -Private
```

若已登录，仅创建 Issues：

```powershell
powershell -ExecutionPolicy Bypass -File docs\exports\create-github-issues.ps1
```

---

## 任务统计

| Sprint | 任务数 | 预估工时 |
|--------|--------|----------|
| Sprint 0 | 4 | 5h |
| Sprint 1 | 3 | 4.5h |
| Sprint 2 | 5 | 10.5h |
| Sprint 3 | 4 | 5.5h |
| Sprint 4 | 4 | 5.5h |
| Sprint 5 | 5 | 13h |
| Sprint 6 | 5 | 9h |
| Sprint 7 | 6 | 3h |
| Sprint 8 | 4 | 6h |
| **合计** | **40** | **~62h（5–7 工作日）** |
