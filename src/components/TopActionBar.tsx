import React from 'react';
import {
  Crop,
  Eye,
  FlipHorizontal2,
  FlipVertical2,
  ImagePlus,
  Lock,
  LockOpen,
  Hand,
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
    <header className="relative z-30 h-13 px-2 sm:px-4 flex items-center justify-between gap-1 sm:gap-2 bg-white/90 dark:bg-[#1C1C20]/90 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800/90 pt-safe shrink-0 overflow-hidden">
      {/* Left: New Image trigger + Zoom readout on wider screens */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenImagePicker}
          className="min-w-[38px] min-h-[38px] sm:min-h-[40px] px-2 sm:px-3 rounded-lg flex items-center justify-center gap-1.5 text-xs sm:text-sm font-medium bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950 hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          title="새 이미지 불러오기"
          aria-label="새 이미지 불러오기"
        >
          <ImagePlus className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">새 이미지</span>
        </button>

        {mode === 'sketch' && (
          <span className="hidden md:inline-block text-xs text-zinc-500 dark:text-zinc-400 font-mono-tabular px-1 whitespace-nowrap">
            {zoomPercent}%
          </span>
        )}
      </div>

      {/* Center: Explicit Mode Toggle (구도 크롭 vs 그리기) */}
      <div
        className="flex items-center p-0.5 sm:p-1 rounded-lg bg-zinc-100 dark:bg-[#141416] border border-zinc-200 dark:border-zinc-800 shrink-0"
        role="tablist"
        aria-label="작업 모드 선택"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'crop'}
          onClick={() => onModeChange('crop')}
          className={`min-h-[34px] sm:min-h-[36px] px-2 sm:px-3 rounded-md text-[11px] sm:text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
          className={`min-h-[34px] sm:min-h-[36px] px-2 sm:px-3 rounded-md text-[11px] sm:text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            mode === 'sketch'
              ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          <Hand className="w-3.5 h-3.5 shrink-0" />
          <span>그리기</span>
        </button>
      </div>

      {/* Right: Flip, Zoom Lock, Clean View (compact on mobile portrait so Eye icon never clips) */}
      <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
        <button
          type="button"
          onClick={onToggleFlipH}
          aria-pressed={flip.horizontal}
          title="좌우 반전"
          aria-label="좌우 반전"
          className={`w-8.5 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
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
          aria-label="상하 반전"
          className={`w-8.5 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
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
          title={zoomPanLocked ? '화면 이동·확대 잠금 해제' : '화면 이동·확대 잠금'}
          aria-label={zoomPanLocked ? '화면 이동·확대 잠금 해제' : '화면 이동·확대 잠금'}
          className={`w-8.5 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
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
          aria-label="UI 숨김 (클린 뷰)"
          className="w-8.5 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors cursor-pointer shrink-0"
        >
          <Eye className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
