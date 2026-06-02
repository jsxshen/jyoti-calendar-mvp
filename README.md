# Vedic Calendar · 印度占星通用星象日历

基于 Swiss Ephemeris 的印度占星（Vedic / Jyotish）公共星象日历 MVP。

## 功能

- **参数配置**：年份、岁差（True Citra / Lahiri / Raman / Krishnamurti）、时区（UTC-12 ~ UTC+14）、交点算法（True / Mean Node）
- **事件类型**：行星换座、星宿切换、逆行起止、同宫合相、日食、月食、新月、满月
- **类别筛选**：换座、星宿、逆行、合相、日食、月食、月相
- **星体筛选**：支持多选，可同时查看多种星体事件
- **月历视图**：网格月历 + 点击日期查看事件
- **PDF 导出**：横版 A4 月历，详见 [需求文档 · PDF 规范](docs/requirements.md)
- **实时计算**：无数据库，全部通过 Swiss Ephemeris 实时生成
- **中文输出**：行星、星座、星宿、星期全部中文化

## 技术栈

- Next.js 15 + TypeScript + Tailwind CSS
- `@swisseph/node`（Swiss Ephemeris 原生绑定）

## 开发

```bash
npm install
npm run setup:fonts   # 首次运行需下载中文字体（PDF 导出）
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000)

## API

```
GET /api/calendar?year=2026&ayanamsa=true_citra&timezone=UTC+8&nodeType=true
```

返回 `AstroEvent[]` JSON 数组。

### 月历 PDF 导出

```
GET /api/calendar/export?year=2026&ayanamsa=true_citra&timezone=UTC+8&nodeType=true
```

返回横版 A4 月历 PDF。**格式与样式规范见 [docs/requirements.md](docs/requirements.md#2-pdf-月历导出规范)。**

页面配置区提供 **「导出 XX 年月历 PDF」** 按钮。

### 参数

| 参数 | 默认值 | 说明 |
|------|--------|------|
| `year` | 当前年 | 1900–2100 |
| `ayanamsa` | `true_citra` | `true_citra` / `lahiri` / `raman` / `krishnamurti` |
| `timezone` | `UTC+8` | 如 `UTC+8`、`UTC-5` |
| `nodeType` | `true` | `true` / `mean` |

## 项目结构

```
src/
├── app/
│   ├── api/calendar/route.ts   # 日历 API
│   ├── page.tsx                # 主页面
│   └── layout.tsx
├── components/
│   └── calendar-ui.tsx         # 配置区、筛选、时间轴
└── lib/
    ├── constants.ts            # 中文名称、星宿表
    ├── ephemeris.ts            # Swiss Ephemeris 封装
    ├── event-engine.ts         # 事件检测引擎
    ├── types.ts                # AstroEvent 类型
    └── utils.ts                # 时间/度数工具
```

## License

Private — MVP
