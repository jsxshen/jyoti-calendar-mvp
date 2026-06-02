# Vedic Calendar 需求文档

印度占星通用星象日历 MVP 功能与格式规范，供开发与导出参考。

---

## 1. 核心功能

### 1.1 参数配置

| 参数 | 默认值 | 说明 |
|------|--------|------|
| 年份 | 当前年 | 1900–2100 |
| 岁差 Ayanamsa | True Citra | `true_citra` / `lahiri` / `raman` / `krishnamurti` |
| 时区 | UTC+8 | `UTC-12` ~ `UTC+14` |
| 交点算法 | True Node | `true` / `mean` |

### 1.2 事件类型

行星换座、星宿切换、逆行起止、同宫合相、日食、月食、新月、满月。

### 1.3 筛选

- **类别筛选**：单选（全部 / 换座 / 星宿 / 逆行 / 合相 / 日食 / 月食 / 月相）
- **星体筛选**：**多选**；未选或点「全部」时显示所有星体；选中多个星体时显示并集（满足任一即显示）
- **交点对照**：勾选后并行获取 True Node / Mean Node 两套数据；北交点、南交点及相关合相事件标注算法类型，其余星体事件不重复显示
- **岁差对照**：第二个下拉框默认为「不对照」；选择第二种岁差后并行获取两套数据，每条事件标注岁差名称（如 True Citra、Lahiri）

### 1.4 视图

- **时间线视图**：按月分组列表
- **月历视图**：网格月历，点击日期查看当日事件；新月/满月 SVG 图标

---

## 2. PDF 月历导出规范

### 2.1 页面

| 项目 | 规格 |
|------|------|
| 纸张 | A4 横向（Landscape） |
| 页数 | 12 页 / 年（每月一页） |
| 左右页边距 | 20 mm |
| 上下页边距 | 18 mm |
| 背景色 | `#FFFFFF` |

### 2.2 字体

| 元素 | 字体 | 字号 | 字重 | 颜色 |
|------|------|------|------|------|
| 标题（如 `2026年 1月`） | Noto Sans SC | 22 pt | Regular | `#111827` |
| 副标题（配置行） | Noto Sans SC | 10 pt | Regular | `#666666` |
| 星期行 | Noto Sans SC | 9 pt | Regular | `#6B7280` |
| 日期数字 | Noto Sans SC | 11 pt | Medium（SemiBold） | `#111827` |
| 星象信息 | Noto Sans SC | 8 pt | Regular | `#111827` |
| 页脚版权 | Noto Sans SC | 8 pt | Regular | `#9CA3AF` |
| 溢出提示 `+N项` | Noto Sans SC | 8 pt | Regular | `#6B7280` |

字体文件：`assets/fonts/NotoSansCJKsc-Regular.otf`、`NotoSansCJKsc-Medium.otf`（`npm run setup:fonts` 下载）。

### 2.3 颜色体系

| 用途 | 色值 |
|------|------|
| 背景 | `#FFFFFF` |
| 正文文字 | `#111827` |
| 副标题 | `#666666` |
| 分割线 / 内边框 / 外边框 | `#E5E7EB` |
| 辅助文字（星期、+N项） | `#6B7280` |
| 页脚 | `#9CA3AF` |

### 2.4 标题区

- **标题**：`{年}年 {月}月`，居中，**无下划线**
- **副标题**：`{Ayanamsa} · {Timezone} · {Node}`，居中  
  示例：`True Citra · UTC+8 · True Node`  
  不使用 `✦` 等装饰符号（避免 PDF 乱码）

### 2.5 月历网格

- **外边框**：0.5 pt，`#E5E7EB`
- **单元格边框**：0.5 pt，`#E5E7EB`
- **星期行**：无背景色，每格有边框
- **星期顺序**：周一至周日
- **空白格**（月初/月末占位）：仅边框，无内容
- **事件溢出**：单元格内截断，超出显示 `+N项`

### 2.6 事件文本格式（PDF 专用）

相对网页完整标题，PDF 单元格内做精简：

| 规则 | 示例 |
|------|------|
| 仅保留 `HH:mm` + 内容，省略日期与星期 | `14:46 水星在水瓶座28°21'开始逆行` |
| 去掉「进入」 | `23:21 金星 Rohini（毕宿）` → `23:21 金星毕宿` |
| 英文星宿名 + 括号中文 → 仅中文宿名（含 `Uttara Phalguni（翼宿）` 等多词名） | `10:07 月亮Uttara 翼宿` → `10:07 月亮翼宿` |
| 行星与宿名之间无空格 | `10:07 月亮 翼宿` → `10:07 月亮翼宿` |

实现：`compactEventLineForPdf()`（`src/lib/event-labels.ts`）

### 2.7 月相图标

| 月相 | 显示 |
|------|------|
| 新月 | Twemoji PNG（`assets/icons/new-moon.png`），位于日期格右上角 |
| 满月 | Twemoji PNG（`assets/icons/full-moon.png`），位于日期格右上角 |

未下载图标时：新月为深灰实心圆，满月为金色实心圆。

### 2.8 页脚

每页底部居中：

```
静神占星©JingAstrology
```

### 2.9 API

```
GET /api/calendar/export?year=2026&ayanamsa=true_citra&timezone=UTC+8&nodeType=true
```

返回 `application/pdf` 附件。PDF **不受** 页面星体/类别筛选影响，始终导出全年全部事件。

---

## 3. 网页事件标题格式

完整标题（时间线 / 月历详情）：

```
YYYY-MM-DD HH:mm 周X {内容}
```

示例：`2026-01-02 01:16 周五 月亮进入 Mrigashira（觜宿）`

---

## 4. 相关源码

| 文件 | 职责 |
|------|------|
| `src/lib/pdf-export.ts` | PDF 布局与样式 |
| `src/lib/event-labels.ts` | 事件标签、`compactEventLineForPdf` |
| `src/lib/compare-mode.ts` | 交点 / 岁差对照合并逻辑 |
| `src/lib/event-filters.ts` | 类别 / 星体筛选（含多选） |
| `scripts/setup-fonts.mjs` | 字体与月相图标下载 |
