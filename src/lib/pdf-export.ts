import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";
import { AYANAMSA_OPTIONS } from "./constants";
import { compactEventLineForPdf } from "./event-labels";
import {
  dayKey,
  getMonthGrid,
  getMoonPhaseMarkers,
  type MoonPhaseMarker,
} from "./event-filters";
import type { AstroEvent } from "./types";
import type { CalendarQueryParams } from "./calendar-params";

type PDFDoc = InstanceType<typeof PDFDocument>;

const FONT_DIR = path.join(process.cwd(), "assets", "fonts");
const ICON_DIR = path.join(process.cwd(), "assets", "icons");
const FONT_REGULAR = path.join(FONT_DIR, "NotoSansCJKsc-Regular.otf");
const FONT_MEDIUM = path.join(FONT_DIR, "NotoSansCJKsc-Medium.otf");
const FULL_MOON_ICON = path.join(ICON_DIR, "full-moon.png");
const NEW_MOON_ICON = path.join(ICON_DIR, "new-moon.png");

const PAGE_WIDTH = 841.89;
const PAGE_HEIGHT = 595.28;

/** mm → pt (72pt / 25.4mm) */
function mm(value: number): number {
  return (value * 72) / 25.4;
}

const MARGIN_X = mm(20);
const MARGIN_Y = mm(18);

const COLOR_BG = "#FFFFFF";
const COLOR_TEXT = "#111827";
const COLOR_SUBTITLE = "#666666";
const COLOR_DIVIDER = "#E5E7EB";
const COLOR_SECONDARY = "#6B7280";
const COLOR_FOOTER = "#9CA3AF";

const TITLE_PT = 22;
const SUBTITLE_PT = 10;
const WEEKDAY_PT = 9;
const DATE_PT = 11;
const EVENT_PT = 8;
const FOOTER_PT = 8;

const HEADER_GAP = 6;
const HEADER_BOTTOM_GAP = 10;
const HEADER_H = TITLE_PT + HEADER_GAP + SUBTITLE_PT + HEADER_BOTTOM_GAP;
const WEEKDAY_ROW_H = 22;
const FOOTER_H = 14;
const COPYRIGHT = "静神占星©JingAstrology";

const OUTER_BORDER_W = 0.5;
const INNER_BORDER_W = 0.5;

const EVENT_LINE = EVENT_PT * 1.35;
const MOON_SIZE = 7;
const CELL_PAD = 4;
const CONTENT_TOP = DATE_PT + 6;

const WEEKDAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

interface FontSet {
  regular: string;
  medium: string;
  fullMoonIcon: string | null;
  newMoonIcon: string | null;
}

function firstExisting(paths: string[]): string | null {
  for (const p of paths) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function ensureFonts(): FontSet {
  if (!fs.existsSync(FONT_REGULAR)) {
    throw new Error("Chinese font not found. Run: npm run setup:fonts");
  }
  return {
    regular: FONT_REGULAR,
    medium: firstExisting([FONT_MEDIUM]) ?? FONT_REGULAR,
    fullMoonIcon: fs.existsSync(FULL_MOON_ICON) ? FULL_MOON_ICON : null,
    newMoonIcon: fs.existsSync(NEW_MOON_ICON) ? NEW_MOON_ICON : null,
  };
}

function groupEventsByDay(
  events: AstroEvent[]
): Map<string, AstroEvent[]> {
  const map = new Map<string, AstroEvent[]>();
  for (const e of events) {
    const key = dayKey(e.year, e.month, e.day);
    const list = map.get(key) ?? [];
    list.push(e);
    map.set(key, list);
  }
  for (const list of map.values()) {
    list.sort((a, b) => a.datetime.localeCompare(b.datetime));
  }
  return map;
}

function truncateText(
  doc: PDFDoc,
  fontSize: number,
  text: string,
  maxWidth: number
): string {
  doc.fontSize(fontSize);
  if (doc.widthOfString(text) <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && doc.widthOfString(`${t}…`) > maxWidth) {
    t = t.slice(0, -1);
  }
  return `${t}…`;
}

function drawNewMoonIcon(doc: PDFDoc, fonts: FontSet, x: number, y: number) {
  if (fonts.newMoonIcon) {
    doc.image(fonts.newMoonIcon, x, y, {
      width: MOON_SIZE,
      height: MOON_SIZE,
    });
    return;
  }
  const cx = x + MOON_SIZE / 2;
  const cy = y + MOON_SIZE / 2;
  const r = MOON_SIZE / 2 - 0.5;
  doc.save();
  doc.circle(cx, cy, r).fill("#1f2937");
  doc.circle(cx, cy, r).lineWidth(0.3).stroke("#374151");
  doc.restore();
}

function drawFullMoonIcon(doc: PDFDoc, fonts: FontSet, x: number, y: number) {
  if (fonts.fullMoonIcon) {
    doc.image(fonts.fullMoonIcon, x, y, {
      width: MOON_SIZE,
      height: MOON_SIZE,
    });
    return;
  }
  const cx = x + MOON_SIZE / 2;
  const cy = y + MOON_SIZE / 2;
  const r = MOON_SIZE / 2 - 0.5;
  doc.save();
  doc.circle(cx, cy, r).fill("#fbbf24");
  doc.circle(cx, cy, r).lineWidth(0.25).stroke("#d97706");
  doc.restore();
}

function drawMoonMarkers(
  doc: PDFDoc,
  fonts: FontSet,
  x: number,
  y: number,
  w: number,
  phases: MoonPhaseMarker[]
) {
  if (phases.length === 0) return;
  const right = x + w - CELL_PAD;
  let iconY = y + CELL_PAD + 1;

  if (phases.includes("new_moon")) {
    drawNewMoonIcon(doc, fonts, right - MOON_SIZE, iconY);
    iconY += MOON_SIZE + 2;
  }
  if (phases.includes("full_moon")) {
    drawFullMoonIcon(doc, fonts, right - MOON_SIZE, iconY);
  }
}

function formatMetaLine(params: CalendarQueryParams): string {
  const ayanamsaLabel =
    AYANAMSA_OPTIONS.find((a) => a.value === params.ayanamsa)?.label ??
    params.ayanamsa;
  const nodeLabel = params.nodeType === "true" ? "True Node" : "Mean Node";
  return `${ayanamsaLabel} · ${params.timezone} · ${nodeLabel}`;
}

function drawMonthHeader(
  doc: PDFDoc,
  year: number,
  month: number,
  params: CalendarQueryParams
) {
  const titleY = MARGIN_Y;

  doc.font("Noto").fontSize(TITLE_PT).fillColor(COLOR_TEXT);
  doc.text(`${year}年 ${month}月`, 0, titleY, {
    width: PAGE_WIDTH,
    align: "center",
    lineBreak: false,
  });

  doc.font("Noto").fontSize(SUBTITLE_PT).fillColor(COLOR_SUBTITLE);
  doc.text(formatMetaLine(params), 0, titleY + TITLE_PT + HEADER_GAP, {
    width: PAGE_WIDTH,
    align: "center",
    lineBreak: false,
  });
}

function strokeCell(
  doc: PDFDoc,
  x: number,
  y: number,
  w: number,
  h: number,
  lineWidth: number
) {
  doc
    .rect(x, y, w, h)
    .lineWidth(lineWidth)
    .strokeColor(COLOR_DIVIDER)
    .stroke();
}

function drawWeekdayRow(
  doc: PDFDoc,
  gridX: number,
  gridY: number,
  colW: number
) {
  for (let ci = 0; ci < 7; ci++) {
    const cx = gridX + ci * colW;
    strokeCell(doc, cx, gridY, colW, WEEKDAY_ROW_H, INNER_BORDER_W);

    doc.font("Noto").fontSize(WEEKDAY_PT).fillColor(COLOR_SECONDARY);
    const labelY = gridY + (WEEKDAY_ROW_H - WEEKDAY_PT) / 2 - 1;
    doc.text(WEEKDAYS[ci], cx, labelY, {
      width: colW,
      align: "center",
      lineBreak: false,
    });
  }
}

function drawDayCell(
  doc: PDFDoc,
  fonts: FontSet,
  x: number,
  y: number,
  w: number,
  h: number,
  day: number | null,
  dayEvents: AstroEvent[],
  phases: MoonPhaseMarker[]
) {
  strokeCell(doc, x, y, w, h, INNER_BORDER_W);
  if (day === null) return;

  doc.font("NotoMedium").fontSize(DATE_PT).fillColor(COLOR_TEXT);
  doc.text(String(day), x + CELL_PAD, y + CELL_PAD, { lineBreak: false });

  drawMoonMarkers(doc, fonts, x, y, w, phases);

  const textX = x + CELL_PAD;
  const textW = w - CELL_PAD * 2;
  const textTop = y + CONTENT_TOP;
  const maxY = y + h - CELL_PAD;
  let cursorY = textTop;

  doc.font("Noto").fontSize(EVENT_PT).fillColor(COLOR_TEXT);

  doc.save();
  doc.rect(x + 0.5, y + 0.5, w - 1, h - 1).clip();

  let hidden = 0;
  for (const event of dayEvents) {
    if (cursorY + EVENT_LINE > maxY) {
      hidden++;
      continue;
    }
    const line = truncateText(
      doc,
      EVENT_PT,
      compactEventLineForPdf(event),
      textW
    );
    doc.text(line, textX, cursorY, { width: textW, lineBreak: false });
    cursorY += EVENT_LINE;
  }

  if (hidden > 0 && cursorY + EVENT_LINE <= maxY) {
    doc.fillColor(COLOR_SECONDARY).text(`+${hidden}项`, textX, cursorY, {
      width: textW,
      lineBreak: false,
    });
  }

  doc.restore();
}

function drawPageFooter(doc: PDFDoc) {
  const y = PAGE_HEIGHT - MARGIN_Y - FOOTER_PT;
  doc.font("Noto").fontSize(FOOTER_PT).fillColor(COLOR_FOOTER);
  doc.text(COPYRIGHT, 0, y, {
    width: PAGE_WIDTH,
    align: "center",
    lineBreak: false,
  });
}

function drawMonthPage(
  doc: PDFDoc,
  fonts: FontSet,
  year: number,
  month: number,
  eventsByDay: Map<string, AstroEvent[]>,
  moonPhases: Map<string, MoonPhaseMarker[]>,
  params: CalendarQueryParams
) {
  doc.addPage({ size: [PAGE_WIDTH, PAGE_HEIGHT], margin: 0 });
  doc.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT).fill(COLOR_BG);

  drawMonthHeader(doc, year, month, params);

  const gridX = MARGIN_X;
  const gridTop = MARGIN_Y + HEADER_H;
  const gridW = PAGE_WIDTH - MARGIN_X * 2;
  const colW = gridW / 7;
  const grid = getMonthGrid(year, month);
  const bodyTop = gridTop + WEEKDAY_ROW_H;
  const bodyH =
    PAGE_HEIGHT - bodyTop - MARGIN_Y - FOOTER_H;
  const rowH = bodyH / grid.length;
  const gridH = WEEKDAY_ROW_H + grid.length * rowH;

  drawWeekdayRow(doc, gridX, gridTop, colW);

  for (let ri = 0; ri < grid.length; ri++) {
    for (let ci = 0; ci < 7; ci++) {
      const day = grid[ri][ci];
      const cx = gridX + ci * colW;
      const cy = bodyTop + ri * rowH;
      const key = day !== null ? dayKey(year, month, day) : "";
      drawDayCell(
        doc,
        fonts,
        cx,
        cy,
        colW,
        rowH,
        day,
        day !== null ? (eventsByDay.get(key) ?? []) : [],
        day !== null ? (moonPhases.get(key) ?? []) : []
      );
    }
  }

  doc
    .rect(gridX, gridTop, gridW, gridH)
    .lineWidth(OUTER_BORDER_W)
    .strokeColor(COLOR_DIVIDER)
    .stroke();

  drawPageFooter(doc);
}

export async function generateCalendarPdf(
  events: AstroEvent[],
  params: CalendarQueryParams
): Promise<Buffer> {
  const fonts = ensureFonts();
  const eventsByDay = groupEventsByDay(events);
  const moonPhases = getMoonPhaseMarkers(events);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: [PAGE_WIDTH, PAGE_HEIGHT],
      margin: 0,
      autoFirstPage: false,
      info: {
        Title: `Vedic Calendar ${params.year}`,
        Author: "JingAstrology",
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk) => chunks.push(chunk as Buffer));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.registerFont("Noto", fonts.regular);
    doc.registerFont("NotoMedium", fonts.medium);

    for (let month = 1; month <= 12; month++) {
      drawMonthPage(
        doc,
        fonts,
        params.year,
        month,
        eventsByDay,
        moonPhases,
        params
      );
    }

    doc.end();
  });
}
