import React from 'react';
import {
  Crop,
  Eye,
  FlipHorizontal2,
  FlipVertical2,
  ImagePlus,
  Lock,
  LockOpen,
  ZoomIn,
} from 'lucide-react';
import { FlipState, WorkspaceMode } from '../types';

interface TopActionBarProps {
  mode: WorkspaceMode;
  flip: FlipState;
  zoomPanLocked: boolean;
  zoomPercent: number;
  onOpenImagePicker: () => void;
  onModeChange: (mode: WorkspaceMode) => void;
  onToggleFlipH: () => void;
  onToggleFlipV: () => void;
  onToggleZoomLock: () => void;
  onHideUI: () => void;
}

export const TopActionBar: React.FC<TopActionBarProps> = ({
  mode,
  flip,
  zoomPanLocked,
  zoomPercent,
  onOpenImagePicker,
  onModeChange,
  onToggleFlipH,
  onToggleFlipV,
  onToggleZoomLock,
  onHideUI,
}) => {
  return (
    <header className="relative z-30 h-13 px-3 sm:px-5 flex items-center justify-between gap-2 bg-white/90 dark:bg-[#1C1C20]/90 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800/90 pt-safe shrink-0">
      {/* Left: New Image trigger + Zoom readout */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenImagePicker}
          className="min-h-[40px] px-3 rounded-lg flex items-center gap-2 text-xs sm:text-sm font-medium bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950 hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          title="새 이미지 불러오기"
        >
          <ImagePlus className="w-4 h-4 shrink-0" />
          <span className="hidden xs:inline sm:inline">새 이미지</span>
        </button>

        {mode === 'sketch' && (
          <span className="hidden md:inline-block text-xs text-zinc-500 dark:text-zinc-400 font-mono-tabular px-1.5 whitespace-nowrap">
            {zoomPercent}%
          </span>
        )}
      </div>

      {/* Center: Explicit Mode Toggle (Crop vs Sketch View) */}
      <div
        className="flex items-center p-1 rounded-lg bg-zinc-100 dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800 shrink-0"
        role="tablist"
        aria-label="작업 모드 선택"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'crop'}
          onClick={() => onModeChange('crop')}
          className={`min-h-[36px] px-2.5 sm:px-3.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            mode === 'crop'
              ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          <Crop className="w-3.5 h-3.5 shrink-0" />
          <span>구도 크롭</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'sketch'}
          onClick={() => onModeChange('sketch')}
          className={`min-h-[36px] px-2.5 sm:px-3.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            mode === 'sketch'
              ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          <ZoomIn className="w-3.5 h-3.5 shrink-0" />
          <span>스케치 보기</span>
        </button>
      </div>

      {/* Right: Flip, Zoom Lock, Clean View */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onToggleFlipH}
          aria-pressed={flip.horizontal}
          title="좌우 반전"
          className={`min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            flip.horizontal
              ? 'bg-zinc-900 text-zinc-50 dark:bg-zinc-200 dark:text-zinc-950'
              : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70'
          }`}
        >
          <FlipHorizontal2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleFlipV}
          aria-pressed={flip.vertical}
          title="상하 반전"
          className={`min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            flip.vertical
              ? 'bg-zinc-900 text-zinc-50 dark:bg-zinc-200 dark:text-zinc-950'
              : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70'
          }`}
        >
          <FlipVertical2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleZoomLock}
          aria-pressed={zoomPanLocked}
          title={zoomPanLocked ? '줌·팬 잠금 해제' : '줌·팬 잠금'}
          className={`min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            zoomPanLocked
              ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40'
              : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70'
          }`}
        >
          {zoomPanLocked ? <Lock className="w-4 h-4" /> : <LockOpen className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onHideUI}
          title="UI 숨김 (클린 뷰)"
          className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors cursor-pointer"
        >
          <Eye className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
