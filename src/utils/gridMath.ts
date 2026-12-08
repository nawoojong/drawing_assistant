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
  effectiveMarginMm: number;
  innerWidthMm: number;
  innerHeightMm: number;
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

export function getMaxMarginMm(widthMm: number, heightMm: number): number {
  const minSide = Math.min(Math.max(10, widthMm), Math.max(10, heightMm));
  return Math.max(0, Math.floor((minSide - 20) / 2));
}

export function getEffectiveMarginMm(
  widthMm: number,
  heightMm: number,
  marginMm: number,
): number {
  const minSide = Math.min(Math.max(10, widthMm), Math.max(10, heightMm));
  const safeMax = Math.max(0, (minSide - 10) / 2);
  const raw = Number.isFinite(marginMm) ? marginMm : 0;
  return Math.max(0, Math.min(raw, safeMax));
}

export function computeSquareGridMetrics(
  widthMm: number,
  heightMm: number,
  cols: number,
  unit: Unit,
  marginMm = 0,
): SquareGridMetrics {
  const safeW = Math.max(10, widthMm);
  const safeH = Math.max(10, heightMm);
  const effectiveMarginMm = getEffectiveMarginMm(safeW, safeH, marginMm);
  const innerWidthMm = Math.max(10, safeW - 2 * effectiveMarginMm);
  const innerHeightMm = Math.max(10, safeH - 2 * effectiveMarginMm);
  const safeCols = Math.max(1, cols);

  const cellSizeMm = innerWidthMm / safeCols;
  const exactRows = innerHeightMm / cellSizeMm;
  const fullRows = Math.floor(exactRows + 1e-6);
  const remainderMm = Math.max(0, innerHeightMm - fullRows * cellSizeMm);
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
    effectiveMarginMm,
    innerWidthMm,
    innerHeightMm,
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
