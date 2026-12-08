import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Copy,
  Minus,
  Pipette,
  Plus,
  RotateCcw,
  Sun,
  Moon,
  Trash2,
  Lightbulb,
  ShieldCheck,
  Camera,
} from 'lucide-react';
import { GRID_COLOR_MAP, LIMITED_PALETTES, PAPER_PRESETS } from '../constants/presets';
import {
  AnalysisSettings,
  GridColorPreset,
  GridSettings,
  LimitedPaletteId,
  PaperSettings,
  PickedColor,
  PosterizeLevel,
  SampleRadius,
  ToolTab,
  Unit,
} from '../types';
import {
  computeSquareGridMetrics,
  formatDimension,
  getMaxMarginMm,
  toMm,
} from '../utils/gridMath';
import { PWAInstallButton } from './PWAInstallButton';

interface ToolPanelsProps {
  activeTab: ToolTab;
  paper: PaperSettings;
  grid: GridSettings;
  analysis: AnalysisSettings;
  pickedColor: PickedColor | null;
  savedSwatches: PickedColor[];
  theme: 'dark' | 'light';
  wakeLockEnabled: boolean;
  wakeLockSupported: boolean;
  lightboxWhiteBackdrop: boolean;
  arCameraActive: boolean;
  arOpacity: number;
  arError: string | null;
  onPaperChange: (next: PaperSettings) => void;
  onGridChange: (next: GridSettings) => void;
  onAnalysisChange: (next: AnalysisSettings) => void;
  onSaveSwatch: (color: PickedColor) => void;
  onRemoveSwatch: (hex: string) => void;
  onSelectSwatch: (color: PickedColor) => void;
  onFitCrop: (mode: 'cover' | 'contain' | 'reset') => void;
  onEnterLightbox: () => void;
  onToggleWakeLock: () => void;
  onToggleTheme: () => void;
  onToggleLightboxWhite: () => void;
  onToggleArCamera: () => void;
  onArOpacityChange: (opacity: number) => void;
}

export const ToolPanels: React.FC<ToolPanelsProps> = ({
  activeTab,
  paper,
  grid,
  analysis,
  pickedColor,
  savedSwatches,
  theme,
  wakeLockEnabled,
  wakeLockSupported,
  lightboxWhiteBackdrop,
  arCameraActive,
  arOpacity,
  arError,
  onPaperChange,
  onGridChange,
  onAnalysisChange,
  onSaveSwatch,
  onRemoveSwatch,
  onSelectSwatch,
  onFitCrop,
  onEnterLightbox,
  onToggleWakeLock,
  onToggleTheme,
  onToggleLightboxWhite,
  onToggleArCamera,
  onArOpacityChange,
}) => {
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [editingAxis, setEditingAxis] = useState<'w' | 'h' | 'm' | null>(null);
  const [wDraft, setWDraft] = useState<string>(() => formatDimension(paper.widthMm, paper.unit));
  const [hDraft, setHDraft] = useState<string>(() => formatDimension(paper.heightMm, paper.unit));
  const [mDraft, setMDraft] = useState<string>(() =>
    formatDimension(grid.marginMm ?? 0, paper.unit),
  );

  useEffect(() => {
    if (editingAxis !== 'w') {
      setWDraft(formatDimension(paper.widthMm, paper.unit));
    }
    if (editingAxis !== 'h') {
      setHDraft(formatDimension(paper.heightMm, paper.unit));
    }
    if (editingAxis !== 'm') {
      setMDraft(formatDimension(grid.marginMm ?? 0, paper.unit));
    }
  }, [paper.widthMm, paper.heightMm, paper.unit, grid.marginMm, editingAxis]);

  const maxMarginMm = getMaxMarginMm(paper.widthMm, paper.heightMm);
  const metrics = computeSquareGridMetrics(
    paper.widthMm,
    paper.heightMm,
    grid.squareCols,
    paper.unit,
    grid.marginMm ?? 0,
  );

  const handleCopyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1400);
  };

  const handleSelectPreset = (presetId: string) => {
    const preset = PAPER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const isLandscape = preset.widthMm >= preset.heightMm;
    onPaperChange({
      ...paper,
      presetId: preset.id,
      widthMm: preset.widthMm,
      heightMm: preset.heightMm,
      isLandscape,
    });
  };

  const handleSwapOrientation = () => {
    onPaperChange({
      ...paper,
      widthMm: paper.heightMm,
      heightMm: paper.widthMm,
      isLandscape: paper.heightMm >= paper.widthMm,
    });
  };

  const handleUnitChange = (nextUnit: Unit) => {
    onPaperChange({ ...paper, unit: nextUnit });
  };

  const handleDimensionDraftChange = (axis: 'w' | 'h', rawValue: string) => {
    // Allow empty string or partial decimal numbers while typing
    const cleaned = rawValue.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    const normalized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;

    if (axis === 'w') setWDraft(normalized);
    else setHDraft(normalized);

    const num = parseFloat(normalized);
    if (!Number.isFinite(num) || num <= 0) return;
    const rawMm = toMm(num, paper.unit);
    if (rawMm < 5) return; // Wait until user finishes typing multi-digit value or blurs
    const clampedMm = Math.min(3000, rawMm);
    const nextW = axis === 'w' ? clampedMm : paper.widthMm;
    const nextH = axis === 'h' ? clampedMm : paper.heightMm;
    onPaperChange({
      ...paper,
      presetId: 'custom',
      widthMm: nextW,
      heightMm: nextH,
      isLandscape: nextW >= nextH,
    });
  };

  const commitDimensionDraft = (axis: 'w' | 'h') => {
    setEditingAxis(null);
    const raw = axis === 'w' ? wDraft : hDraft;
    const num = parseFloat(raw);
    if (!Number.isFinite(num) || num <= 0) {
      if (axis === 'w') setWDraft(formatDimension(paper.widthMm, paper.unit));
      else setHDraft(formatDimension(paper.heightMm, paper.unit));
      return;
    }
    const clampedMm = Math.max(10, Math.min(3000, toMm(num, paper.unit)));
    const nextW = axis === 'w' ? clampedMm : paper.widthMm;
    const nextH = axis === 'h' ? clampedMm : paper.heightMm;
    onPaperChange({
      ...paper,
      presetId: 'custom',
      widthMm: nextW,
      heightMm: nextH,
      isLandscape: nextW >= nextH,
    });
    if (axis === 'w') setWDraft(formatDimension(nextW, paper.unit));
    else setHDraft(formatDimension(nextH, paper.unit));
  };

  const handleMarginDraftChange = (rawValue: string) => {
    const cleaned = rawValue.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    const normalized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
    setMDraft(normalized);

    if (normalized === '') return;
    const num = parseFloat(normalized);
    if (!Number.isFinite(num) || num < 0) return;
    const clampedMm = Math.max(0, Math.min(maxMarginMm, toMm(num, paper.unit)));
    onGridChange({ ...grid, marginMm: Math.round(clampedMm * 10) / 10 });
  };

  const commitMarginDraft = () => {
    setEditingAxis(null);
    if (mDraft.trim() === '') {
      onGridChange({ ...grid, marginMm: 0 });
      setMDraft(formatDimension(0, paper.unit));
      return;
    }
    const num = parseFloat(mDraft);
    if (!Number.isFinite(num) || num < 0) {
      setMDraft(formatDimension(metrics.effectiveMarginMm, paper.unit));
      return;
    }
    const clampedMm = Math.max(0, Math.min(maxMarginMm, toMm(num, paper.unit)));
    const roundedMm = Math.round(clampedMm * 10) / 10;
    onGridChange({ ...grid, marginMm: roundedMm });
    setMDraft(formatDimension(roundedMm, paper.unit));
  };

  if (activeTab === 'crop') {
    const ratioPresets = PAPER_PRESETS.filter((p) => p.group === 'ratio');
    const paperPresets = PAPER_PRESETS.filter((p) => p.group === 'paper');
    const fPresets = PAPER_PRESETS.filter((p) => p.group === 'f-size');

    return (
      <div className="space-y-5 text-sm">
        {/* Real-time Grid Physical Readout */}
        <div className="p-3.5 rounded-xl bg-zinc-100 dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800 space-y-2">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">물리 규격</div>
              <div className="mt-0.5 text-xs sm:text-sm font-semibold font-mono-tabular">
                {formatDimension(paper.widthMm, paper.unit)} × {formatDimension(paper.heightMm, paper.unit)}{' '}
                {paper.unit}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">한 칸 크기 (S)</div>
              <div className="mt-0.5 text-xs sm:text-sm font-semibold font-mono-tabular">
                {metrics.cellSizeDisplay} {metrics.unitLabel}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">세로 칸 (Ny)</div>
              <div className="mt-0.5 text-xs sm:text-sm font-semibold font-mono-tabular">
                {metrics.exactRows.toFixed(1)} 칸
              </div>
            </div>
          </div>
          {metrics.effectiveMarginMm > 0 && (
            <div className="pt-1.5 border-t border-zinc-200/80 dark:border-zinc-800 text-[11px] text-zinc-500 dark:text-zinc-400 font-mono-tabular">
              여백 {formatDimension(metrics.effectiveMarginMm, paper.unit)} {paper.unit} 적용 · 그림 영역{' '}
              {formatDimension(metrics.innerWidthMm, paper.unit)} ×{' '}
              {formatDimension(metrics.innerHeightMm, paper.unit)} {paper.unit}
            </div>
          )}
        </div>

        {/* Orientation + Unit + Custom W/H */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">도화지 치수 & 방향</span>
            <div className="flex items-center gap-2">
              <div className="flex p-0.5 rounded-lg bg-zinc-100 dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800">
                {(['mm', 'inch'] as Unit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => handleUnitChange(u)}
                    className={`min-h-[32px] px-2.5 rounded-md text-xs font-mono-tabular transition-colors cursor-pointer ${
                      paper.unit === u
                        ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleSwapOrientation}
                className="min-h-[36px] px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-medium flex items-center gap-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>{paper.widthMm >= paper.heightMm ? '가로형' : '세로형'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block mb-1">
                가로 W ({paper.unit})
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={wDraft}
                onFocus={(e) => {
                  setEditingAxis('w');
                  const el = e.currentTarget;
                  requestAnimationFrame(() => el.select());
                }}
                onChange={(e) => handleDimensionDraftChange('w', e.target.value)}
                onBlur={() => commitDimensionDraft('w')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                }}
                className="w-full min-h-[40px] px-3 rounded-lg bg-zinc-50 dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-zinc-400"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block mb-1">
                세로 H ({paper.unit})
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={hDraft}
                onFocus={(e) => {
                  setEditingAxis('h');
                  const el = e.currentTarget;
                  requestAnimationFrame(() => el.select());
                }}
                onChange={(e) => handleDimensionDraftChange('h', e.target.value)}
                onBlur={() => commitDimensionDraft('h')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                }}
                className="w-full min-h-[40px] px-3 rounded-lg bg-zinc-50 dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-zinc-400"
              />
            </label>
          </div>
        </div>

        {/* Presets */}
        <div className="space-y-3">
          <div>
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">표준 비율</div>
            <div className="grid grid-cols-4 gap-1.5">
              {ratioPresets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p.id)}
                  className={`min-h-[42px] px-2 py-1.5 rounded-lg border text-center transition-colors cursor-pointer ${
                    paper.presetId === p.id
                      ? 'bg-zinc-900 text-zinc-50 border-zinc-900 dark:bg-zinc-100 dark:text-zinc-950 dark:border-zinc-100'
                      : 'bg-zinc-50 dark:bg-[#141416] border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600'
                  }`}
                >
                  <div className="text-xs font-semibold font-mono-tabular">{p.subtitle}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">용지 & F호 캔버스</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {[...paperPresets, ...fPresets].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p.id)}
                  className={`min-h-[44px] px-2.5 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    paper.presetId === p.id
                      ? 'bg-zinc-900 text-zinc-50 border-zinc-900 dark:bg-zinc-100 dark:text-zinc-950 dark:border-zinc-100'
                      : 'bg-zinc-50 dark:bg-[#141416] border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600'
                  }`}
                >
                  <div className="text-xs font-medium truncate">{p.name}</div>
                  <div className="text-[10px] opacity-70 font-mono-tabular">{p.subtitle}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Crop Actions */}
        <div className="pt-1 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onFitCrop('cover')}
            className="flex-1 min-h-[40px] px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#141416] text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            프레임 채우기
          </button>
          <button
            type="button"
            onClick={() => onFitCrop('contain')}
            className="flex-1 min-h-[40px] px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#141416] text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            전체 맞추기
          </button>
          <button
            type="button"
            onClick={() => onFitCrop('reset')}
            className="min-h-[40px] px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#141416] text-xs font-medium flex items-center gap-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>크롭 초기화</span>
          </button>
        </div>
      </div>
    );
  }

  if (activeTab === 'grid') {
    return (
      <div className="space-y-5 text-sm">
        {/* Grid Type */}
        <div className="grid grid-cols-3 p-1 rounded-lg bg-zinc-100 dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800">
          {(
            [
              { id: 'square', label: '정사각형' },
              { id: 'divided', label: '등분 분할' },
              { id: 'none', label: '그리드 끄기' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onGridChange({ ...grid, type: item.id })}
              className={`min-h-[38px] rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                grid.type === item.id
                  ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Square Grid Controls */}
        {grid.type === 'square' && (
          <div className="space-y-3 p-3.5 rounded-xl bg-zinc-100 dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-medium">가로 칸 수 (Nx)</div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono-tabular">
                  1칸 = {metrics.cellSizeDisplay} {metrics.unitLabel} · 세로 {metrics.exactRows.toFixed(1)}칸
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onGridChange({ ...grid, squareCols: Math.max(2, grid.squareCols - 1) })
                  }
                  className="w-10 h-10 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 flex items-center justify-center cursor-pointer"
                  aria-label="가로 칸 수 감소"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-9 text-center font-semibold font-mono-tabular">
                  {grid.squareCols}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onGridChange({ ...grid, squareCols: Math.min(24, grid.squareCols + 1) })
                  }
                  className="w-10 h-10 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 flex items-center justify-center cursor-pointer"
                  aria-label="가로 칸 수 증가"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
            <input
              type="range"
              min={2}
              max={24}
              value={grid.squareCols}
              onChange={(e) => onGridChange({ ...grid, squareCols: Number(e.target.value) })}
              className="w-full studio-slider"
            />
            {metrics.remainderRatio > 0.03 && (
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono-tabular">
                정사각형 비율 유지를 위해 하단에{' '}
                {formatDimension(metrics.remainderMm, paper.unit)} {metrics.unitLabel} 여백이 점선으로 표시됩니다.
              </p>
            )}
          </div>
        )}

        {/* Divided Grid Controls */}
        {grid.type === 'divided' && (
          <div className="space-y-3 p-3.5 rounded-xl bg-zinc-100 dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onGridChange({ ...grid, dividedCols: 3, dividedRows: 3 })}
                className={`flex-1 min-h-[38px] rounded-lg border text-xs font-medium cursor-pointer ${
                  grid.dividedCols === 3 && grid.dividedRows === 3
                    ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700'
                }`}
              >
                3×3 삼분할
              </button>
              <button
                type="button"
                onClick={() => onGridChange({ ...grid, dividedCols: 4, dividedRows: 4 })}
                className={`flex-1 min-h-[38px] rounded-lg border text-xs font-medium cursor-pointer ${
                  grid.dividedCols === 4 && grid.dividedRows === 4
                    ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-950'
                    : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700'
                }`}
              >
                4×4 등분
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-500 dark:text-zinc-400">가로 (N)</span>
                  <span className="font-mono-tabular font-semibold">{grid.dividedCols}</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={16}
                  value={grid.dividedCols}
                  onChange={(e) => onGridChange({ ...grid, dividedCols: Number(e.target.value) })}
                  className="w-full studio-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-500 dark:text-zinc-400">세로 (M)</span>
                  <span className="font-mono-tabular font-semibold">{grid.dividedRows}</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={16}
                  value={grid.dividedRows}
                  onChange={(e) => onGridChange({ ...grid, dividedRows: Number(e.target.value) })}
                  className="w-full studio-slider"
                />
              </div>
            </div>
          </div>
        )}

        {/* Paper Margin / Border Frame */}
        <div className="space-y-3 p-3.5 rounded-xl bg-zinc-100 dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-medium">여백 · 테두리</div>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono-tabular">
                {metrics.effectiveMarginMm > 0
                  ? `내부 영역 ${formatDimension(metrics.innerWidthMm, paper.unit)}×${formatDimension(metrics.innerHeightMm, paper.unit)} ${paper.unit}`
                  : '마스킹 테이프·여백 없음'}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                inputMode="decimal"
                aria-label={`여백 크기 (${paper.unit})`}
                value={mDraft}
                onFocus={(e) => {
                  setEditingAxis('m');
                  const el = e.currentTarget;
                  requestAnimationFrame(() => el.select());
                }}
                onChange={(e) => handleMarginDraftChange(e.target.value)}
                onBlur={commitMarginDraft}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                }}
                className="w-16 min-h-[34px] px-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-xs text-right font-mono-tabular focus:outline-none focus:ring-2 focus:ring-zinc-400"
              />
              <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-tabular w-6">
                {paper.unit}
              </span>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={maxMarginMm}
            step={paper.unit === 'inch' ? 1.27 : 1}
            value={Math.min(maxMarginMm, metrics.effectiveMarginMm)}
            onChange={(e) => {
              const val = Math.round(Number(e.target.value) * 10) / 10;
              onGridChange({ ...grid, marginMm: val });
            }}
            className="w-full studio-slider"
          />

          <div className="grid grid-cols-5 gap-1.5">
            {(paper.unit === 'inch' ? [0, 0.25, 0.5, 0.75, 1] : [0, 5, 10, 15, 20]).map(
              (presetVal) => {
                const presetMm = toMm(presetVal, paper.unit);
                const disabled = presetMm > maxMarginMm;
                const isSelected = Math.abs(metrics.effectiveMarginMm - presetMm) < 0.35;
                return (
                  <button
                    key={presetVal}
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      onGridChange({ ...grid, marginMm: Math.round(presetMm * 10) / 10 })
                    }
                    className={`min-h-[32px] rounded-md border text-[11px] font-mono-tabular transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                      isSelected
                        ? 'bg-zinc-900 text-zinc-50 border-zinc-900 dark:bg-zinc-100 dark:text-zinc-950 dark:border-zinc-100'
                        : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {presetVal === 0 ? '없음' : `${presetVal}${paper.unit === 'inch' ? '"' : ''}`}
                  </button>
                );
              },
            )}
          </div>
        </div>

        {/* Sub-guides & Toggles */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onGridChange({ ...grid, showDiagonals: !grid.showDiagonals })}
            className={`min-h-[42px] px-3 rounded-lg border text-xs font-medium text-left flex items-center justify-between transition-colors cursor-pointer ${
              grid.showDiagonals
                ? 'bg-zinc-900 text-zinc-50 border-zinc-900 dark:bg-zinc-100 dark:text-zinc-950'
                : 'bg-zinc-50 dark:bg-[#141416] border-zinc-200 dark:border-zinc-800'
            }`}
          >
            <span>칸 대각선 (×)</span>
            <span className="font-mono-tabular text-[11px]">{grid.showDiagonals ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => onGridChange({ ...grid, showGoldenRatio: !grid.showGoldenRatio })}
            className={`min-h-[42px] px-3 rounded-lg border text-xs font-medium text-left flex items-center justify-between transition-colors cursor-pointer ${
              grid.showGoldenRatio
                ? 'bg-zinc-900 text-zinc-50 border-zinc-900 dark:bg-zinc-100 dark:text-zinc-950'
                : 'bg-zinc-50 dark:bg-[#141416] border-zinc-200 dark:border-zinc-800'
            }`}
          >
            <span>황금비율 (φ)</span>
            <span className="font-mono-tabular text-[11px]">{grid.showGoldenRatio ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => onGridChange({ ...grid, showCoordinates: !grid.showCoordinates })}
            className={`min-h-[42px] px-3 rounded-lg border text-xs font-medium text-left flex items-center justify-between transition-colors cursor-pointer ${
              grid.showCoordinates
                ? 'bg-zinc-900 text-zinc-50 border-zinc-900 dark:bg-zinc-100 dark:text-zinc-950'
                : 'bg-zinc-50 dark:bg-[#141416] border-zinc-200 dark:border-zinc-800'
            }`}
          >
            <span>좌표 라벨 (A1)</span>
            <span className="font-mono-tabular text-[11px]">{grid.showCoordinates ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => onGridChange({ ...grid, dualContrast: !grid.dualContrast })}
            className={`min-h-[42px] px-3 rounded-lg border text-xs font-medium text-left flex items-center justify-between transition-colors cursor-pointer ${
              grid.dualContrast
                ? 'bg-zinc-900 text-zinc-50 border-zinc-900 dark:bg-zinc-100 dark:text-zinc-950'
                : 'bg-zinc-50 dark:bg-[#141416] border-zinc-200 dark:border-zinc-800'
            }`}
          >
            <span>이중 대비선</span>
            <span className="font-mono-tabular text-[11px]">{grid.dualContrast ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {/* Color & Stroke */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">그리드 색상</span>
            <div className="flex items-center gap-2">
              {Object.entries(GRID_COLOR_MAP).map(([key, info]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onGridChange({ ...grid, colorPreset: key as GridColorPreset })}
                  title={info.label}
                  className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-transform cursor-pointer ${
                    grid.colorPreset === key
                      ? 'border-zinc-900 dark:border-white scale-110'
                      : 'border-zinc-300 dark:border-zinc-700'
                  }`}
                  style={{ backgroundColor: info.swatch }}
                >
                  {grid.colorPreset === key && (
                    <Check
                      className={`w-3.5 h-3.5 ${
                        key === 'dual-white' || key === 'amber' ? 'text-zinc-900' : 'text-white'
                      }`}
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-500 dark:text-zinc-400">선 두께</span>
                <span className="font-mono-tabular">{grid.lineWidth.toFixed(1)}px</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={3}
                step={0.5}
                value={grid.lineWidth}
                onChange={(e) => onGridChange({ ...grid, lineWidth: Number(e.target.value) })}
                className="w-full studio-slider"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-500 dark:text-zinc-400">투명도</span>
                <span className="font-mono-tabular">{Math.round(grid.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.15}
                max={1}
                step={0.05}
                value={grid.opacity}
                onChange={(e) => onGridChange({ ...grid, opacity: Number(e.target.value) })}
                className="w-full studio-slider"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'value') {
    const posterizeOptions: { value: PosterizeLevel; label: string }[] = [
      { value: 0, label: '원본' },
      { value: 2, label: '2단계(노탄)' },
      { value: 3, label: '3단계' },
      { value: 5, label: '5단계' },
      { value: 7, label: '7단계' },
    ];

    return (
      <div className="space-y-5 text-sm">
        {/* Grayscale & Notan Value */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium">색상 모드</div>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                휘도 기반 흑백 변환 (Y = 0.299R + 0.587G + 0.114B)
              </div>
            </div>
            <div
              className="flex p-0.5 rounded-lg bg-zinc-100 dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800 shrink-0"
              role="radiogroup"
              aria-label="색상 모드 선택"
            >
              <button
                type="button"
                role="radio"
                aria-checked={!analysis.grayscale}
                onClick={() => onAnalysisChange({ ...analysis, grayscale: false })}
                className={`min-h-[34px] px-3 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  !analysis.grayscale
                    ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                컬러
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={analysis.grayscale}
                onClick={() => onAnalysisChange({ ...analysis, grayscale: true })}
                className={`min-h-[34px] px-3 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  analysis.grayscale
                    ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                흑백
              </button>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium mb-1.5">명도 단계화 (Posterize / Notan)</div>
            <div className="grid grid-cols-5 gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800">
              {posterizeOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    onAnalysisChange({ ...analysis, posterizeLevels: opt.value })
                  }
                  className={`min-h-[36px] px-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    analysis.posterizeLevels === opt.value
                      ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {analysis.posterizeLevels > 0 && (
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-500 dark:text-zinc-400">명도 임계값 보정</span>
                <span className="font-mono-tabular">
                  {analysis.thresholdBias > 0 ? `+${analysis.thresholdBias}` : analysis.thresholdBias}
                </span>
              </div>
              <input
                type="range"
                min={-40}
                max={40}
                step={2}
                value={analysis.thresholdBias}
                onChange={(e) =>
                  onAnalysisChange({ ...analysis, thresholdBias: Number(e.target.value) })
                }
                className="w-full studio-slider"
              />
            </div>
          )}

          {/* Squint Blur */}
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium">스퀸트 모드 (블러로 큰 덩어리 파악)</span>
              <span className="font-mono-tabular">{analysis.blurRadius}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={24}
              step={1}
              value={analysis.blurRadius}
              onChange={(e) =>
                onAnalysisChange({ ...analysis, blurRadius: Number(e.target.value) })
              }
              className="w-full studio-slider"
            />
          </div>

          {/* Limited Palette Simulation (Phase 4) */}
          <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">제한 팔레트 시뮬레이션</span>
              {analysis.grayscale && analysis.limitedPalette !== 'none' && (
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                  흑백 모드 중엔 비활성
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {LIMITED_PALETTES.map((pal) => {
                const isSelected = analysis.limitedPalette === pal.id;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    onClick={() =>
                      onAnalysisChange({
                        ...analysis,
                        limitedPalette: pal.id as LimitedPaletteId,
                        grayscale: pal.id !== 'none' ? false : analysis.grayscale,
                      })
                    }
                    className={`min-h-[42px] px-3 py-2 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-zinc-900 text-zinc-50 border-zinc-900 dark:bg-zinc-100 dark:text-zinc-950 dark:border-zinc-100'
                        : 'bg-zinc-50 dark:bg-[#141416] border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">{pal.name}</div>
                      <div className="text-[10px] opacity-70 truncate">{pal.subtitle}</div>
                    </div>
                    {pal.pigments.length > 0 && (
                      <div className="flex items-center gap-1 shrink-0">
                        {pal.pigments.map((pig) => (
                          <span
                            key={pig.name}
                            title={pig.name}
                            className="w-4 h-4 rounded-xs border border-black/20 dark:border-white/25"
                            style={{ backgroundColor: pig.hex }}
                          />
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Eyedropper & Color Mixing Guide */}
        <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                onAnalysisChange({ ...analysis, eyedropperActive: !analysis.eyedropperActive })
              }
              className={`min-h-[42px] px-3.5 rounded-lg text-xs font-medium flex items-center gap-2 border transition-colors cursor-pointer whitespace-nowrap ${
                analysis.eyedropperActive
                  ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-950'
                  : 'bg-zinc-50 dark:bg-[#141416] border-zinc-200 dark:border-zinc-800'
              }`}
            >
              <Pipette className="w-4 h-4" />
              <span>{analysis.eyedropperActive ? '스포이드 활성 중' : '스포이드 켜기'}</span>
            </button>

            <div className="flex p-0.5 rounded-lg bg-zinc-100 dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800">
              {([1, 3, 5] as SampleRadius[]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onAnalysisChange({ ...analysis, sampleSize: sz })}
                  className={`min-h-[34px] px-2.5 rounded-md text-xs font-mono-tabular transition-colors cursor-pointer ${
                    analysis.sampleSize === sz
                      ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {sz}×{sz}
                </button>
              ))}
            </div>
          </div>

          {pickedColor ? (
            <div className="p-3 rounded-xl bg-zinc-100 dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-11 h-11 rounded-lg border border-black/15 dark:border-white/20 shrink-0"
                    style={{ backgroundColor: pickedColor.hex }}
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-tabular font-semibold text-sm">{pickedColor.hex}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyHex(pickedColor.hex)}
                        className="p-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                        title="HEX 복사"
                      >
                        {copiedHex === pickedColor.hex ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <div className="text-[11px] font-mono-tabular text-zinc-500 dark:text-zinc-400">
                      RGB({pickedColor.r}, {pickedColor.g}, {pickedColor.b})
                    </div>
                  </div>
                </div>

                {/* Complementary Swatch */}
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <div className="text-[10px] text-zinc-500 dark:text-zinc-400">보색 가이드</div>
                    <div className="text-[11px] font-mono-tabular">{pickedColor.compHex}</div>
                  </div>
                  <div
                    className="w-8 h-8 rounded-md border border-black/15 dark:border-white/20 shrink-0"
                    style={{ backgroundColor: pickedColor.compHex }}
                    title={`보색 ${pickedColor.compHex}`}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1 border-t border-zinc-200/80 dark:border-zinc-800">
                <div className="flex items-center gap-3 font-mono-tabular text-zinc-600 dark:text-zinc-300">
                  <span>명도 V {pickedColor.v}%</span>
                  <span>채도 S {pickedColor.s}%</span>
                  <span>단계 {pickedColor.valueStep}/10</span>
                </div>
                <button
                  type="button"
                  onClick={() => onSaveSwatch(pickedColor)}
                  className="min-h-[32px] px-2.5 rounded-md bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[11px] font-medium hover:bg-zinc-50 dark:hover:bg-zinc-700 cursor-pointer"
                >
                  + 팔레트 저장
                </button>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#141416] border border-dashed border-zinc-300 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400">
              스포이드를 켜고 이미지 위를 터치하거나 드래그하면 RGB, 명도(V%), 채도(S%), 보색을 분석합니다.
            </div>
          )}

          {savedSwatches.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              {savedSwatches.map((sw) => (
                <div
                  key={sw.hex}
                  className="group relative flex items-center gap-1.5 pr-1.5 pl-1 py-1 rounded-lg bg-zinc-100 dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800"
                >
                  <button
                    type="button"
                    onClick={() => onSelectSwatch(sw)}
                    className="flex items-center gap-1.5 cursor-pointer"
                  >
                    <span
                      className="w-5 h-5 rounded-sm border border-black/15 dark:border-white/20"
                      style={{ backgroundColor: sw.hex }}
                    />
                    <span className="text-[11px] font-mono-tabular">{sw.hex}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveSwatch(sw.hex)}
                    className="p-0.5 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                    aria-label={`${sw.hex} 삭제`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Tab 4: Lightbox & Studio Convenience
  return (
    <div className="space-y-4 text-sm">
      <div className="p-4 rounded-xl bg-zinc-100 dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800 space-y-3">
        <div>
          <div className="text-xs font-semibold">트레이싱 라이트박스 모드</div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
            화면 위에 종이를 대고 본뜰 때 손바닥이나 종이 접촉으로 화면이 밀리지 않도록 모든 터치를 잠급니다.
          </p>
        </div>

        <label className="flex items-center justify-between gap-3 py-1 cursor-pointer">
          <span className="text-xs text-zinc-700 dark:text-zinc-300">라이트박스 배경을 순백색(#FFF)으로</span>
          <input
            type="checkbox"
            checked={lightboxWhiteBackdrop}
            onChange={onToggleLightboxWhite}
            className="w-4 h-4 accent-zinc-900 dark:accent-zinc-100"
          />
        </label>

        <button
          type="button"
          onClick={onEnterLightbox}
          className="w-full min-h-[44px] rounded-xl bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950 text-xs font-semibold flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer"
        >
          <Lightbulb className="w-4 h-4" />
          <span>라이트박스 터치 잠금 시작</span>
        </button>
      </div>

      {/* AR Camera Overlay (Phase 4) */}
      <div className="p-4 rounded-xl bg-zinc-100 dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800 space-y-3">
        <div>
          <div className="text-xs font-semibold">AR 카메라 비교 오버레이</div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
            후면 카메라로 실제 도화지를 비추면서 반투명 레퍼런스와 비율·선 각도를 겹쳐 비교합니다.
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleArCamera}
          className={`w-full min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-2 border transition-colors cursor-pointer ${
            arCameraActive
              ? 'bg-rose-600 text-white border-rose-600 hover:bg-rose-700'
              : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800'
          }`}
        >
          <Camera className="w-4 h-4" />
          <span>{arCameraActive ? 'AR 카메라 비교 종료' : 'AR 카메라 비교 시작'}</span>
        </button>

        {arCameraActive && (
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-zinc-500 dark:text-zinc-400">레퍼런스 투명도</span>
              <span className="font-mono-tabular">{Math.round(arOpacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.15}
              max={0.85}
              step={0.05}
              value={arOpacity}
              onChange={(e) => onArOpacityChange(Number(e.target.value))}
              className="w-full studio-slider"
            />
          </div>
        )}

        {arError && (
          <p className="text-xs text-rose-500 dark:text-rose-400">{arError}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onToggleWakeLock}
          className={`min-h-[48px] px-3.5 rounded-xl border flex items-center justify-between transition-colors cursor-pointer ${
            wakeLockEnabled
              ? 'bg-zinc-900 text-zinc-50 border-zinc-900 dark:bg-zinc-100 dark:text-zinc-950'
              : 'bg-zinc-50 dark:bg-[#141416] border-zinc-200 dark:border-zinc-800'
          }`}
        >
          <div className="flex items-center gap-2.5 text-left">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <div>
              <div className="text-xs font-medium">화면 꺼짐 방지</div>
              <div className="text-[10px] opacity-70">
                {wakeLockSupported
                  ? wakeLockEnabled
                    ? '활성화됨'
                    : '꺼짐 (자동 잠금 허용)'
                  : '이 브라우저에서 미지원'}
              </div>
            </div>
          </div>
          <span className="text-xs font-mono-tabular">{wakeLockEnabled ? 'ON' : 'OFF'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          className="min-h-[48px] px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#141416] flex items-center justify-between transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 text-left">
            {theme === 'dark' ? <Moon className="w-4 h-4 shrink-0" /> : <Sun className="w-4 h-4 shrink-0" />}
            <div>
              <div className="text-xs font-medium">무채색 스튜디오 테마</div>
              <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                {theme === 'dark' ? '다크 그레이 (#141416)' : '저채도 라이트 (#F5F5F7)'}
              </div>
            </div>
          </div>
          <span className="text-xs font-mono-tabular">{theme === 'dark' ? 'DARK' : 'LIGHT'}</span>
        </button>
      </div>

      <PWAInstallButton />
    </div>
  );
};
