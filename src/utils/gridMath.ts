import { MM_PER_INCH } from '../constants/presets';
import { Unit } from '../types';

export interface SquareGridMetrics {
  cellSizeMm: number;
  cellSizeDisplay: string;
  exactRows: number;
  fullRows: number;
  remainderMm: number;
  remainderRatio: number;
  unitLabel: string;
}

export function formatDimension(mm: number, unit: Unit): string {
  if (unit === 'inch') {
    return (mm / MM_PER_INCH).toFixed(2);
  }
  return Number.isInteger(mm) ? String(mm) : mm.toFixed(1);
}

export function toMm(value: number, unit: Unit): number {
  return unit === 'inch' ? value * MM_PER_INCH : value;
}

export function computeSquareGridMetrics(
  widthMm: number,
  heightMm: number,
  cols: number,
  unit: Unit,
): SquareGridMetrics {
  const safeW = Math.max(10, widthMm);
  const safeH = Math.max(10, heightMm);
  const safeCols = Math.max(1, cols);

  const cellSizeMm = safeW / safeCols;
  const exactRows = safeH / cellSizeMm;
  const fullRows = Math.floor(exactRows + 1e-6);
  const remainderMm = Math.max(0, safeH - fullRows * cellSizeMm);
  const remainderRatio = Math.max(0, exactRows - fullRows);

  const displayVal = unit === 'inch' ? cellSizeMm / MM_PER_INCH : cellSizeMm;
  const cellSizeDisplay = unit === 'inch' ? displayVal.toFixed(2) : displayVal.toFixed(1);

  return {
    cellSizeMm,
    cellSizeDisplay,
    exactRows,
    fullRows,
    remainderMm,
    remainderRatio,
    unitLabel: unit === 'inch' ? 'in' : 'mm',
  };
}

export function getColLabel(index: number): string {
  let n = index;
  let label = '';
  while (n >= 0) {
    label = String.fromCharCode(65 + (n % 26)) + label;
    n = Math.floor(n / 26) - 1;
  }
  return label;
}
