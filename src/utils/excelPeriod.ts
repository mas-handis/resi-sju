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
