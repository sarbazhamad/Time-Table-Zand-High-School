import {
  AppDataState,
  ClassSection,
  Subject,
  Teacher,
  TimetableEntry,
} from '../types/timetable';
import {
  getDayName,
  getPeriodLabel,
  getPeriodShortLabel,
  slotKey,
  toKurdishDigits,
} from './kurdish';

const FONT_FAMILY = '"Vazirmatn", "Noto Sans Arabic", system-ui, -apple-system, sans-serif';
const NAVY = '#1e3a8a';
const NAVY_DARK = '#172e6e';
const GOLD = '#d97706';
const SLATE_900 = '#0f172a';
const SLATE_700 = '#334155';
const SLATE_500 = '#64748b';
const SLATE_300 = '#cbd5e1';
const SLATE_200 = '#e2e8f0';
const SLATE_50 = '#f8fafc';

async function ensureFontsLoaded(): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness check fails offline
    }
  }
}

function sanitizeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_').trim() || 'timetable';
}

function triggerCanvasDownload(canvas: HTMLCanvasElement, filename: string): Promise<void> {
  return new Promise((resolve) => {
    const finish = (url: string, revoke: boolean) => {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename.endsWith('.png') ? filename : `${filename}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (revoke) {
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      }
      resolve();
    };

    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        if (blob) {
          finish(URL.createObjectURL(blob), true);
        } else {
          finish(canvas.toDataURL('image/png'), false);
        }
      }, 'image/png');
    } else {
      finish(canvas.toDataURL('image/png'), false);
    }
  });
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (!text) return '';
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawOfficialHeader(
  ctx: CanvasRenderingContext2D,
  state: AppDataState,
  title: string,
  subtitle: string | null,
  x: number,
  y: number,
  width: number
): number {
  const headerH = subtitle ? 104 : 88;
  ctx.save();
  ctx.direction = 'rtl';

  // Top gold accent strip
  ctx.fillStyle = GOLD;
  ctx.fillRect(x, y, width, 4);

  // Right side (RTL): Ministry, Directorate, School Name
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';

  ctx.font = `600 13px ${FONT_FAMILY}`;
  ctx.fillStyle = SLATE_500;
  ctx.fillText('حکومەتی هەرێمی کوردستان · وەزارەتی پەروەردە', x + width, y + 14);

  ctx.font = `700 15px ${FONT_FAMILY}`;
  ctx.fillStyle = NAVY;
  ctx.fillText(state.branding.directorate || 'بەڕێوەبەرێتی پەروەردە', x + width, y + 36);

  ctx.font = `800 21px ${FONT_FAMILY}`;
  ctx.fillStyle = SLATE_900;
  ctx.fillText(state.branding.schoolName || 'ناوی خوێندنگا', x + width, y + 60);

  // Left side (RTL): Document Title & Academic Year
  ctx.textAlign = 'left';
  ctx.font = `800 20px ${FONT_FAMILY}`;
  ctx.fillStyle = NAVY;
  ctx.fillText(fitText(ctx, title, width * 0.48), x, y + 20);

  ctx.font = `600 14px ${FONT_FAMILY}`;
  ctx.fillStyle = SLATE_700;
  ctx.fillText(`ساڵی خوێندن: ${state.branding.academicYear || '—'}`, x, y + 52);

  if (subtitle) {
    ctx.font = `500 13px ${FONT_FAMILY}`;
    ctx.fillStyle = SLATE_500;
    ctx.fillText(fitText(ctx, subtitle, width * 0.55), x, y + 76);
  }

  // Bottom navy divider line
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, y + headerH);
  ctx.lineTo(x + width, y + headerH);
  ctx.stroke();

  ctx.restore();
  return headerH;
}

function drawOfficialFooter(
  ctx: CanvasRenderingContext2D,
  principalName: string,
  x: number,
  y: number,
  width: number
): number {
  const footerH = 62;
  ctx.save();
  ctx.direction = 'rtl';

  ctx.strokeStyle = SLATE_300;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y + 8);
  ctx.lineTo(x + width, y + 8);
  ctx.stroke();

  // Right side: date
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.font = `500 13px ${FONT_FAMILY}`;
  ctx.fillStyle = SLATE_500;
  ctx.fillText(`بەرواری دەرچوون: ${new Date().toLocaleDateString('ar-IQ')}`, x + width, y + 22);

  // Left side: Principal signature
  ctx.textAlign = 'center';
  const sigCenterX = x + 110;
  ctx.font = `700 13px ${FONT_FAMILY}`;
  ctx.fillStyle = SLATE_700;
  ctx.fillText('بەڕێوەبەری خوێندنگا', sigCenterX, y + 18);

  ctx.font = `700 15px ${FONT_FAMILY}`;
  ctx.fillStyle = SLATE_900;
  ctx.fillText(principalName || '____________________', sigCenterX, y + 38);

  ctx.restore();
  return footerH;
}

function createHiDpiCanvas(width: number, height: number, scale = 2) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  return { canvas, ctx };
}

function buildLookupMaps(state: AppDataState) {
  const classMap = new Map<string, ClassSection>(state.classes.map((c) => [c.id, c]));
  const teacherMap = new Map<string, Teacher>(state.teachers.map((t) => [t.id, t]));
  const subjectMap = new Map<string, Subject>(state.subjects.map((s) => [s.id, s]));
  const classEntryMap = new Map<string, TimetableEntry>();
  const teacherEntryMap = new Map<string, TimetableEntry>();
  for (const e of state.entries) {
    classEntryMap.set(`${e.classId}|${e.dayId}|${e.period}`, e);
    teacherEntryMap.set(`${e.teacherId}|${e.dayId}|${e.period}`, e);
  }
  return { classMap, teacherMap, subjectMap, classEntryMap, teacherEntryMap };
}

/**
 * Draw a single class timetable block starting at (padX, startY), returning total height consumed.
 */
function drawClassTimetableBlock(
  ctx: CanvasRenderingContext2D,
  state: AppDataState,
  cls: ClassSection,
  teacherMap: Map<string, Teacher>,
  subjectMap: Map<string, Subject>,
  classEntryMap: Map<string, TimetableEntry>,
  x: number,
  startY: number,
  contentWidth: number
): number {
  const { activeDays, periodsPerDay, periodTimings } = state.timeStructure;
  let y = startY;

  const headerH = drawOfficialHeader(
    ctx,
    state,
    `خشتەی هەفتانەی ${cls.name}`,
    null,
    x,
    y,
    contentWidth
  );
  y += headerH + 20;

  const dayColW = 140;
  const periodColW = (contentWidth - dayColW) / periodsPerDay;
  const theadH = 56;
  const rowH = 78;

  ctx.save();
  ctx.direction = 'rtl';

  // Header row (RTL: Day column on the RIGHT, Period 1..N going Right -> Left)
  const dayColX = x + contentWidth - dayColW;
  ctx.fillStyle = NAVY;
  ctx.fillRect(x, y, contentWidth, theadH);

  // Day header cell
  ctx.strokeStyle = NAVY_DARK;
  ctx.lineWidth = 1;
  ctx.strokeRect(dayColX, y, dayColW, theadH);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 14px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ڕۆژ / وانە', dayColX + dayColW / 2, y + theadH / 2);

  for (let i = 0; i < periodsPerDay; i++) {
    const pt = periodTimings[i];
    const p = i + 1;
    const colX = dayColX - (i + 1) * periodColW;
    ctx.strokeStyle = NAVY_DARK;
    ctx.strokeRect(colX, y, periodColW, theadH);

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 14px ${FONT_FAMILY}`;
    ctx.fillText(getPeriodLabel(p), colX + periodColW / 2, y + 20);

    if (pt) {
      ctx.fillStyle = '#bfdbfe';
      ctx.font = `500 12px ${FONT_FAMILY}`;
      ctx.save();
      ctx.direction = 'ltr';
      ctx.fillText(`${pt.startTime} - ${pt.endTime}`, colX + periodColW / 2, y + 40);
      ctx.restore();
    }
  }
  y += theadH;

  // Body rows
  for (const dayId of activeDays) {
    // Day label cell
    ctx.fillStyle = SLATE_50;
    ctx.fillRect(dayColX, y, dayColW, rowH);
    ctx.strokeStyle = SLATE_300;
    ctx.lineWidth = 1;
    ctx.strokeRect(dayColX, y, dayColW, rowH);

    ctx.fillStyle = SLATE_900;
    ctx.font = `700 15px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getDayName(dayId), dayColX + dayColW / 2, y + rowH / 2);

    for (let i = 0; i < periodsPerDay; i++) {
      const p = i + 1;
      const colX = dayColX - (i + 1) * periodColW;
      const isBlocked = !!cls.blockedSlots[slotKey(dayId, p)];
      const entry = classEntryMap.get(`${cls.id}|${dayId}|${p}`);
      const subj = entry ? subjectMap.get(entry.subjectId) : undefined;
      const teacher = entry ? teacherMap.get(entry.teacherId) : undefined;

      // Cell background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(colX, y, periodColW, rowH);
      ctx.strokeStyle = SLATE_300;
      ctx.lineWidth = 1;
      ctx.strokeRect(colX, y, periodColW, rowH);

      const inset = 5;
      if (isBlocked) {
        ctx.fillStyle = '#f1f5f9';
        drawRoundedRect(ctx, colX + inset, y + inset, periodColW - inset * 2, rowH - inset * 2, 6);
        ctx.fill();
        ctx.fillStyle = SLATE_500;
        ctx.font = `600 12px ${FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('داخراو / پشوو', colX + periodColW / 2, y + rowH / 2);
      } else if (entry) {
        ctx.fillStyle = subj?.color ?? SLATE_50;
        drawRoundedRect(ctx, colX + inset, y + inset, periodColW - inset * 2, rowH - inset * 2, 7);
        ctx.fill();
        ctx.strokeStyle = subj?.borderColor ?? SLATE_200;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = subj?.textColor ?? SLATE_900;
        ctx.font = `700 14px ${FONT_FAMILY}`;
        const subjTitle = fitText(ctx, subj?.name ?? '—', periodColW - 18);
        ctx.fillText(subjTitle, colX + periodColW / 2, y + (entry.doubleGroupId ? 24 : 29));

        ctx.fillStyle = SLATE_700;
        ctx.font = `500 12px ${FONT_FAMILY}`;
        const tName = fitText(ctx, teacher?.name ?? '—', periodColW - 18);
        ctx.fillText(tName, colX + periodColW / 2, y + (entry.doubleGroupId ? 44 : 52));

        if (entry.doubleGroupId) {
          ctx.fillStyle = subj?.textColor ?? NAVY;
          ctx.font = `600 10px ${FONT_FAMILY}`;
          ctx.fillText('وانەی دووانە', colX + periodColW / 2, y + 62);
        }
      } else {
        ctx.fillStyle = SLATE_300;
        ctx.font = `500 14px ${FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('—', colX + periodColW / 2, y + rowH / 2);
      }
    }

    y += rowH;
  }

  ctx.restore();

  y += 14;
  const footerH = drawOfficialFooter(ctx, state.branding.principalName, x, y, contentWidth);
  y += footerH;

  return y - startY;
}

/**
 * Draw a single teacher timetable block starting at (x, startY).
 */
function drawTeacherTimetableBlock(
  ctx: CanvasRenderingContext2D,
  state: AppDataState,
  teacher: Teacher,
  classMap: Map<string, ClassSection>,
  subjectMap: Map<string, Subject>,
  teacherEntryMap: Map<string, TimetableEntry>,
  x: number,
  startY: number,
  contentWidth: number
): number {
  const { activeDays, periodsPerDay, periodTimings } = state.timeStructure;
  let y = startY;

  const totalLessons = state.entries.filter((e) => e.teacherId === teacher.id).length;
  const typeLabel = teacher.type === 'permanent' ? 'مامۆستای میلاک' : 'مامۆستای میوان / وانەبێژ';
  const subtitle = `${typeLabel} · کۆی بەشەوانەی هەفتانە: ${toKurdishDigits(totalLessons)} وانە`;

  const headerH = drawOfficialHeader(
    ctx,
    state,
    `خشتەی مامۆستا: ${teacher.name}`,
    subtitle,
    x,
    y,
    contentWidth
  );
  y += headerH + 20;

  const dayColW = 140;
  const periodColW = (contentWidth - dayColW) / periodsPerDay;
  const theadH = 54;
  const rowH = 74;

  ctx.save();
  ctx.direction = 'rtl';

  const dayColX = x + contentWidth - dayColW;
  ctx.fillStyle = NAVY;
  ctx.fillRect(x, y, contentWidth, theadH);

  ctx.strokeStyle = NAVY_DARK;
  ctx.lineWidth = 1;
  ctx.strokeRect(dayColX, y, dayColW, theadH);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 14px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ڕۆژ / وانە', dayColX + dayColW / 2, y + theadH / 2);

  for (let i = 0; i < periodsPerDay; i++) {
    const pt = periodTimings[i];
    const p = i + 1;
    const colX = dayColX - (i + 1) * periodColW;
    ctx.strokeStyle = NAVY_DARK;
    ctx.strokeRect(colX, y, periodColW, theadH);

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 14px ${FONT_FAMILY}`;
    ctx.fillText(getPeriodShortLabel(p), colX + periodColW / 2, y + 19);

    if (pt) {
      ctx.fillStyle = '#bfdbfe';
      ctx.font = `500 12px ${FONT_FAMILY}`;
      ctx.save();
      ctx.direction = 'ltr';
      ctx.fillText(`${pt.startTime} - ${pt.endTime}`, colX + periodColW / 2, y + 39);
      ctx.restore();
    }
  }
  y += theadH;

  for (const dayId of activeDays) {
    ctx.fillStyle = SLATE_50;
    ctx.fillRect(dayColX, y, dayColW, rowH);
    ctx.strokeStyle = SLATE_300;
    ctx.lineWidth = 1;
    ctx.strokeRect(dayColX, y, dayColW, rowH);

    ctx.fillStyle = SLATE_900;
    ctx.font = `700 15px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getDayName(dayId), dayColX + dayColW / 2, y + rowH / 2);

    for (let i = 0; i < periodsPerDay; i++) {
      const p = i + 1;
      const colX = dayColX - (i + 1) * periodColW;
      const entry = teacherEntryMap.get(`${teacher.id}|${dayId}|${p}`);
      const cls = entry ? classMap.get(entry.classId) : undefined;
      const subj = entry ? subjectMap.get(entry.subjectId) : undefined;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(colX, y, periodColW, rowH);
      ctx.strokeStyle = SLATE_300;
      ctx.lineWidth = 1;
      ctx.strokeRect(colX, y, periodColW, rowH);

      const inset = 5;
      if (entry) {
        ctx.fillStyle = subj?.color ?? SLATE_50;
        drawRoundedRect(ctx, colX + inset, y + inset, periodColW - inset * 2, rowH - inset * 2, 7);
        ctx.fill();
        ctx.strokeStyle = subj?.borderColor ?? SLATE_200;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = SLATE_900;
        ctx.font = `700 14px ${FONT_FAMILY}`;
        ctx.fillText(fitText(ctx, cls?.name ?? '—', periodColW - 18), colX + periodColW / 2, y + 27);

        ctx.fillStyle = subj?.textColor ?? SLATE_700;
        ctx.font = `600 12px ${FONT_FAMILY}`;
        ctx.fillText(fitText(ctx, subj?.name ?? '—', periodColW - 18), colX + periodColW / 2, y + 50);
      } else {
        ctx.fillStyle = SLATE_300;
        ctx.font = `500 14px ${FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('—', colX + periodColW / 2, y + rowH / 2);
      }
    }
    y += rowH;
  }

  ctx.restore();

  y += 14;
  const footerH = drawOfficialFooter(ctx, state.branding.principalName, x, y, contentWidth);
  y += footerH;

  return y - startY;
}

/**
 * 1. Export single Class timetable as crisp PNG
 */
export async function exportClassTimetablePng(state: AppDataState, classId: string): Promise<boolean> {
  const cls = state.classes.find((c) => c.id === classId);
  if (!cls) return false;
  await ensureFontsLoaded();

  const { teacherMap, subjectMap, classEntryMap } = buildLookupMaps(state);
  const pad = 42;
  const contentW = Math.max(1060, 140 + state.timeStructure.periodsPerDay * 165);
  const blockH = 88 + 20 + 56 + state.timeStructure.activeDays.length * 78 + 14 + 62;
  const { canvas, ctx } = createHiDpiCanvas(contentW + pad * 2, blockH + pad * 2, 2);

  drawClassTimetableBlock(ctx, state, cls, teacherMap, subjectMap, classEntryMap, pad, pad, contentW);

  const fileName = `خشتەی_${sanitizeFileName(cls.name)}.png`;
  await triggerCanvasDownload(canvas, fileName);
  return true;
}

/**
 * 2. Export ALL classes stacked in one crisp high-res PNG
 */
export async function exportAllClassesPng(state: AppDataState): Promise<boolean> {
  if (state.classes.length === 0) return false;
  await ensureFontsLoaded();

  const { teacherMap, subjectMap, classEntryMap } = buildLookupMaps(state);
  const pad = 42;
  const gapBetween = 48;
  const contentW = Math.max(1060, 140 + state.timeStructure.periodsPerDay * 165);
  const singleBlockH = 88 + 20 + 56 + state.timeStructure.activeDays.length * 78 + 14 + 62;
  const totalH =
    pad * 2 + state.classes.length * singleBlockH + Math.max(0, state.classes.length - 1) * gapBetween;

  // Cap scale for very tall multi-class sheets to stay safely within browser canvas limits
  const scale = totalH > 5500 ? 1.5 : 2;
  const { canvas, ctx } = createHiDpiCanvas(contentW + pad * 2, totalH, scale);

  let y = pad;
  for (let i = 0; i < state.classes.length; i++) {
    const usedH = drawClassTimetableBlock(
      ctx,
      state,
      state.classes[i],
      teacherMap,
      subjectMap,
      classEntryMap,
      pad,
      y,
      contentW
    );
    y += usedH;
    if (i < state.classes.length - 1) {
      // Subtle cut divider line between class sheets
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = SLATE_300;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pad, y + gapBetween / 2);
      ctx.lineTo(pad + contentW, y + gapBetween / 2);
      ctx.stroke();
      ctx.restore();
      y += gapBetween;
    }
  }

  const fileName = `${sanitizeFileName(state.branding.schoolName)}_خشتەی_هەموو_پۆلەکان.png`;
  await triggerCanvasDownload(canvas, fileName);
  return true;
}

/**
 * 3. Export single Teacher timetable as crisp PNG
 */
export async function exportTeacherTimetablePng(state: AppDataState, teacherId: string): Promise<boolean> {
  const teacher = state.teachers.find((t) => t.id === teacherId);
  if (!teacher) return false;
  await ensureFontsLoaded();

  const { classMap, subjectMap, teacherEntryMap } = buildLookupMaps(state);
  const pad = 42;
  const contentW = Math.max(1060, 140 + state.timeStructure.periodsPerDay * 165);
  const blockH = 104 + 20 + 54 + state.timeStructure.activeDays.length * 74 + 14 + 62;
  const { canvas, ctx } = createHiDpiCanvas(contentW + pad * 2, blockH + pad * 2, 2);

  drawTeacherTimetableBlock(ctx, state, teacher, classMap, subjectMap, teacherEntryMap, pad, pad, contentW);

  const fileName = `خشتەی_${sanitizeFileName(teacher.name)}.png`;
  await triggerCanvasDownload(canvas, fileName);
  return true;
}

/**
 * 4. Export ALL teacher slips stacked in one crisp PNG
 */
export async function exportAllTeachersPng(state: AppDataState): Promise<boolean> {
  if (state.teachers.length === 0) return false;
  await ensureFontsLoaded();

  const { classMap, subjectMap, teacherEntryMap } = buildLookupMaps(state);
  const pad = 42;
  const gapBetween = 48;
  const contentW = Math.max(1060, 140 + state.timeStructure.periodsPerDay * 165);
  const singleBlockH = 104 + 20 + 54 + state.timeStructure.activeDays.length * 74 + 14 + 62;
  const totalH =
    pad * 2 + state.teachers.length * singleBlockH + Math.max(0, state.teachers.length - 1) * gapBetween;

  const scale = totalH > 6000 ? 1.25 : totalH > 4000 ? 1.5 : 2;
  const { canvas, ctx } = createHiDpiCanvas(contentW + pad * 2, totalH, scale);

  let y = pad;
  for (let i = 0; i < state.teachers.length; i++) {
    const usedH = drawTeacherTimetableBlock(
      ctx,
      state,
      state.teachers[i],
      classMap,
      subjectMap,
      teacherEntryMap,
      pad,
      y,
      contentW
    );
    y += usedH;
    if (i < state.teachers.length - 1) {
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = SLATE_300;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pad, y + gapBetween / 2);
      ctx.lineTo(pad + contentW, y + gapBetween / 2);
      ctx.stroke();
      ctx.restore();
      y += gapBetween;
    }
  }

  const fileName = `${sanitizeFileName(state.branding.schoolName)}_خشتەی_مامۆستایان.png`;
  await triggerCanvasDownload(canvas, fileName);
  return true;
}

/**
 * 5. Export Panoramic Master Wall Timetable (All Classes × All Days × All Periods) as crisp wide PNG
 */
export async function exportMasterWallPng(state: AppDataState): Promise<boolean> {
  if (state.classes.length === 0) return false;
  await ensureFontsLoaded();

  const { teacherMap, subjectMap, classEntryMap } = buildLookupMaps(state);
  const { activeDays, periodsPerDay } = state.timeStructure;

  const pad = 36;
  const classColW = 148;
  const cellW = 78;
  const totalPeriodCols = activeDays.length * periodsPerDay;
  const contentW = classColW + totalPeriodCols * cellW;
  const dayHeadH = 34;
  const periodHeadH = 28;
  const rowH = 56;
  const headerH = 88;
  const footerH = 62;
  const totalH = pad * 2 + headerH + 18 + dayHeadH + periodHeadH + state.classes.length * rowH + 14 + footerH;

  const scale = contentW > 2600 ? 1.5 : 2;
  const { canvas, ctx } = createHiDpiCanvas(contentW + pad * 2, totalH, scale);

  let y = pad;
  drawOfficialHeader(ctx, state, 'خشتەی گشتی وانەکانی خوێندنگا (دیوار)', null, pad, y, contentW);
  y += headerH + 18;

  ctx.save();
  ctx.direction = 'rtl';

  const classColX = pad + contentW - classColW;

  // Top-right corner: پۆل / هۆبە
  ctx.fillStyle = NAVY;
  ctx.fillRect(classColX, y, classColW, dayHeadH + periodHeadH);
  ctx.strokeStyle = NAVY_DARK;
  ctx.lineWidth = 1;
  ctx.strokeRect(classColX, y, classColW, dayHeadH + periodHeadH);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 13px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('پۆل / هۆبە', classColX + classColW / 2, y + (dayHeadH + periodHeadH) / 2);

  // Day headers & Period sub-headers (Right -> Left)
  for (let dIdx = 0; dIdx < activeDays.length; dIdx++) {
    const dayId = activeDays[dIdx];
    const dayWidth = periodsPerDay * cellW;
    const dayRightX = classColX - dIdx * dayWidth;
    const dayLeftX = dayRightX - dayWidth;

    ctx.fillStyle = NAVY;
    ctx.fillRect(dayLeftX, y, dayWidth, dayHeadH);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(dayLeftX, y, dayWidth, dayHeadH);

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 13px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getDayName(dayId), dayLeftX + dayWidth / 2, y + dayHeadH / 2);

    for (let pIdx = 0; pIdx < periodsPerDay; pIdx++) {
      const p = pIdx + 1;
      const cellX = dayRightX - (pIdx + 1) * cellW;
      ctx.fillStyle = NAVY_DARK;
      ctx.fillRect(cellX, y + dayHeadH, cellW, periodHeadH);
      ctx.strokeStyle = NAVY;
      ctx.lineWidth = 1;
      ctx.strokeRect(cellX, y + dayHeadH, cellW, periodHeadH);

      ctx.fillStyle = '#dbeafe';
      ctx.font = `700 11px ${FONT_FAMILY}`;
      ctx.fillText(toKurdishDigits(p), cellX + cellW / 2, y + dayHeadH + periodHeadH / 2);
    }
  }
  y += dayHeadH + periodHeadH;

  // Class rows
  for (const cls of state.classes) {
    // Class label cell
    ctx.fillStyle = SLATE_50;
    ctx.fillRect(classColX, y, classColW, rowH);
    ctx.strokeStyle = SLATE_300;
    ctx.lineWidth = 1;
    ctx.strokeRect(classColX, y, classColW, rowH);

    // Color bar on right edge
    ctx.fillStyle = cls.color;
    ctx.fillRect(classColX + classColW - 6, y + 6, 4, rowH - 12);

    ctx.fillStyle = SLATE_900;
    ctx.font = `700 12px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(fitText(ctx, cls.name, classColW - 18), classColX + classColW - 14, y + rowH / 2);

    for (let dIdx = 0; dIdx < activeDays.length; dIdx++) {
      const dayId = activeDays[dIdx];
      const dayWidth = periodsPerDay * cellW;
      const dayRightX = classColX - dIdx * dayWidth;

      for (let pIdx = 0; pIdx < periodsPerDay; pIdx++) {
        const p = pIdx + 1;
        const cellX = dayRightX - (pIdx + 1) * cellW;
        const isBlocked = !!cls.blockedSlots[slotKey(dayId, p)];
        const entry = classEntryMap.get(`${cls.id}|${dayId}|${p}`);
        const subj = entry ? subjectMap.get(entry.subjectId) : undefined;
        const teacher = entry ? teacherMap.get(entry.teacherId) : undefined;

        ctx.fillStyle = isBlocked ? '#f1f5f9' : entry ? subj?.color ?? '#ffffff' : '#ffffff';
        ctx.fillRect(cellX, y, cellW, rowH);
        ctx.strokeStyle = SLATE_300;
        ctx.lineWidth = 1;
        ctx.strokeRect(cellX, y, cellW, rowH);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        if (isBlocked) {
          ctx.fillStyle = SLATE_500;
          ctx.font = `600 10px ${FONT_FAMILY}`;
          ctx.fillText('داخراو', cellX + cellW / 2, y + rowH / 2);
        } else if (entry) {
          ctx.fillStyle = subj?.textColor ?? SLATE_900;
          ctx.font = `700 11px ${FONT_FAMILY}`;
          ctx.fillText(
            fitText(ctx, subj?.shortName ?? subj?.name ?? '', cellW - 8),
            cellX + cellW / 2,
            y + 20
          );

          ctx.fillStyle = SLATE_700;
          ctx.font = `500 10px ${FONT_FAMILY}`;
          const shortTeacher = teacher?.name.replace(/^م\.\s*/, '') ?? '';
          ctx.fillText(fitText(ctx, shortTeacher, cellW - 8), cellX + cellW / 2, y + 38);
        } else {
          ctx.fillStyle = SLATE_300;
          ctx.font = `500 11px ${FONT_FAMILY}`;
          ctx.fillText('—', cellX + cellW / 2, y + rowH / 2);
        }
      }

      // Stronger vertical day separator
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(dayRightX - dayWidth, y);
      ctx.lineTo(dayRightX - dayWidth, y + rowH);
      ctx.stroke();
    }

    y += rowH;
  }

  ctx.restore();

  y += 14;
  drawOfficialFooter(ctx, state.branding.principalName, pad, y, contentW);

  const fileName = `${sanitizeFileName(state.branding.schoolName)}_خشتەی_گشتی_دیوار.png`;
  await triggerCanvasDownload(canvas, fileName);
  return true;
}

/**
 * 6. Export Daily Substitution Plan as crisp PNG (ideal for WhatsApp/Viber sharing)
 */
export async function exportSubstitutionsPng(state: AppDataState): Promise<boolean> {
  const { substitutionPlan, entries, timeStructure } = state;
  const absentSet = new Set(substitutionPlan.absentTeacherIds);
  const affected = entries
    .filter((e) => e.dayId === substitutionPlan.dayId && absentSet.has(e.teacherId))
    .sort((a, b) => a.period - b.period || a.classId.localeCompare(b.classId));

  if (affected.length === 0) return false;
  await ensureFontsLoaded();

  const { classMap, teacherMap, subjectMap } = buildLookupMaps(state);

  const pad = 42;
  const cols = [
    { label: 'وانە', w: 135 },
    { label: 'کات', w: 120 },
    { label: 'پۆل / هۆبە', w: 165 },
    { label: 'بابەت', w: 165 },
    { label: 'مامۆستای غایب', w: 185 },
    { label: 'مامۆستای جێگرەوە', w: 195 },
    { label: 'واژۆ', w: 115 },
  ];
  const contentW = cols.reduce((s, c) => s + c.w, 0);
  const headerH = 104;
  const theadH = 46;
  const rowH = 50;
  const footerH = 62;
  const totalH = pad * 2 + headerH + 20 + theadH + affected.length * rowH + 14 + footerH;

  const { canvas, ctx } = createHiDpiCanvas(contentW + pad * 2, totalH, 2);

  let y = pad;
  drawOfficialHeader(
    ctx,
    state,
    `خشتەی جێگرەوەی ڕۆژانە — ${getDayName(substitutionPlan.dayId)}`,
    `بەروار: ${substitutionPlan.dateLabel} · ژمارەی وانەکان: ${toKurdishDigits(affected.length)}`,
    pad,
    y,
    contentW
  );
  y += headerH + 20;

  ctx.save();
  ctx.direction = 'rtl';

  // Header row (Right -> Left)
  let colRightX = pad + contentW;
  for (const col of cols) {
    const colX = colRightX - col.w;
    ctx.fillStyle = NAVY;
    ctx.fillRect(colX, y, col.w, theadH);
    ctx.strokeStyle = NAVY_DARK;
    ctx.lineWidth = 1;
    ctx.strokeRect(colX, y, col.w, theadH);

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 13px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(col.label, colX + col.w / 2, y + theadH / 2);
    colRightX = colX;
  }
  y += theadH;

  // Data rows
  affected.forEach((e, idx) => {
    const cls = classMap.get(e.classId);
    const subj = subjectMap.get(e.subjectId);
    const absT = teacherMap.get(e.teacherId);
    const subId = substitutionPlan.substitutes[e.id];
    const subT = subId ? teacherMap.get(subId) : undefined;
    const timing = timeStructure.periodTimings.find((pt) => pt.period === e.period);

    const rowBg = idx % 2 === 0 ? '#ffffff' : SLATE_50;
    const values = [
      { text: getPeriodLabel(e.period), color: SLATE_900, weight: 700, ltr: false },
      { text: timing ? `${timing.startTime} - ${timing.endTime}` : '—', color: SLATE_700, weight: 500, ltr: true },
      { text: cls?.name ?? '—', color: SLATE_900, weight: 700, ltr: false },
      { text: subj?.name ?? '—', color: SLATE_900, weight: 600, ltr: false },
      { text: absT?.name ?? '—', color: '#b91c1c', weight: 600, ltr: false },
      {
        text: subT?.name ?? 'دیارینەکراوە',
        color: subT ? '#047857' : SLATE_500,
        weight: 700,
        ltr: false,
      },
      { text: '', color: SLATE_700, weight: 500, ltr: false },
    ];

    let rx = pad + contentW;
    cols.forEach((col, cIdx) => {
      const cx = rx - col.w;
      const val = values[cIdx];
      ctx.fillStyle = rowBg;
      ctx.fillRect(cx, y, col.w, rowH);
      ctx.strokeStyle = SLATE_300;
      ctx.lineWidth = 1;
      ctx.strokeRect(cx, y, col.w, rowH);

      if (val.text) {
        ctx.save();
        if (val.ltr) ctx.direction = 'ltr';
        ctx.fillStyle = val.color;
        ctx.font = `${val.weight} 13px ${FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(fitText(ctx, val.text, col.w - 14), cx + col.w / 2, y + rowH / 2);
        ctx.restore();
      }
      rx = cx;
    });

    y += rowH;
  });

  ctx.restore();

  y += 14;
  drawOfficialFooter(ctx, state.branding.principalName, pad, y, contentW);

  const fileName = `جێگرەوەی_${getDayName(substitutionPlan.dayId)}_${substitutionPlan.dateLabel}.png`;
  await triggerCanvasDownload(canvas, fileName);
  return true;
}
