import { ShipmentRecord } from '../types';

export type ExportPeriodMode = 'month' | 'year';

export const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

const SHORT_ID_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

/**
 * Converts a Date or ISO string to local YYYY-MM-DD key.
 */
export function toLocalDateKey(input: Date | string): string {
  const dt = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(dt.getTime())) return '';
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Formats a YYYY-MM-DD key into a readable Indonesian short date (e.g. "30 Nov 2026").
 */
export function formatShortIndoDate(dateKey: string): string {
  const match = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateKey;
  const [, y, m, d] = match;
  const monthIdx = Number.parseInt(m, 10) - 1;
  const monthLabel = SHORT_ID_MONTHS[monthIdx] ?? m;
  return `${Number.parseInt(d, 10)} ${monthLabel} ${y}`;
}

/**
 * Builds a human-readable label for a daily / date-range filter.
 */
export function formatDateRangeLabel(startDate: string, endDate: string): string {
  const start = startDate.trim();
  const end = endDate.trim();
  if (!start && !end) return 'Semua Tanggal';
  if (start && end) {
    const [from, to] = start <= end ? [start, end] : [end, start];
    if (from === to) return formatShortIndoDate(from);
    return `${formatShortIndoDate(from)} – ${formatShortIndoDate(to)}`;
  }
  if (start) return `Mulai ${formatShortIndoDate(start)}`;
  return `Sampai ${formatShortIndoDate(end)}`;
}

/**
 * Builds a filename-safe slug for a daily / date-range Excel export.
 */
export function buildDateRangeFilenameSlug(startDate: string, endDate: string): string {
  const start = startDate.trim();
  const end = endDate.trim();
  if (!start && !end) return 'semua-tanggal';
  if (start && end) {
    const [from, to] = start <= end ? [start, end] : [end, start];
    return from === to ? from : `${from}_sd_${to}`;
  }
  if (start) return `mulai-${start}`;
  return `sampai-${end}`;
}

/**
 * Filters shipment history by inclusive local calendar date range (YYYY-MM-DD).
 * Supports single day (startDate === endDate), multi-day range, open-ended, or all dates.
 */
export function filterHistoryByDateRange(
  history: ShipmentRecord[],
  options: { startDate?: string; endDate?: string }
): ShipmentRecord[] {
  const rawStart = (options.startDate ?? '').trim();
  const rawEnd = (options.endDate ?? '').trim();
  if (!rawStart && !rawEnd) return history;

  let from = rawStart;
  let to = rawEnd;
  if (from && to && from > to) {
    [from, to] = [to, from];
  }

  return history.filter((rec) => {
    const key = toLocalDateKey(rec.createdAt);
    if (!key) return false;
    if (from && key < from) return false;
    if (to && key > to) return false;
    return true;
  });
}

/**
 * Filters shipment history by calendar month or full year in local time.
 */
export function filterHistoryByPeriod(
  history: ShipmentRecord[],
  options: { mode: ExportPeriodMode; year: number; month: number }
): ShipmentRecord[] {
  return history.filter((rec) => {
    const dt = new Date(rec.createdAt);
    if (Number.isNaN(dt.getTime())) return false;
    const recYear = dt.getFullYear();
    const recMonth = dt.getMonth() + 1;
    if (recYear !== options.year) return false;
    if (options.mode === 'month' && recMonth !== options.month) return false;
    return true;
  });
}
