import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Contrast,
  Crop,
  EyeOff,
  Grid3x3,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { SAMPLE_REFERENCES } from './constants/presets';
import {
  AnalysisSettings,
  CropTransform,
  FlipState,
  GridSettings,
  PaperSettings,
  PickedColor,
  SampleReference,
  ToolTab,
  ViewTransform,
  WorkspaceMode,
} from './types';
import { getEffectiveMarginMm } from './utils/gridMath';
import {
  computeFilteredCanvas,
  loadAndDownsampleFile,
  loadAndDownsampleFromSrc,
  MAX_PREVIEW_EDGE,
} from './utils/imageProcessing';
import {
  loadCustomImageDataUrl,
  loadPreferences,
  saveCustomImageDataUrl,
  savePreferences,
} from './utils/storage';
import { CanvasStage } from './components/CanvasStage';
import { TopActionBar } from './components/TopActionBar';
import { ToolPanels } from './components/ToolPanels';
import { ImagePickerModal } from './components/ImagePickerModal';
import { LightboxOverlay } from './components/LightboxOverlay';
import { OfflineIndicator } from './components/OfflineIndicator';

export const App: React.FC = () => {
  const initialPrefs = useMemo(() => loadPreferences(), []);

  const [theme, setTheme] = useState<'dark' | 'light'>(initialPrefs.theme);
  const [paper, setPaper] = useState<PaperSettings>(initialPrefs.paper);
  const [grid, setGrid] = useState<GridSettings>(initialPrefs.grid);
  const [analysis, setAnalysis] = useState<AnalysisSettings>({
    ...initialPrefs.analysis,
    eyedropperActive: false,
  });
  const [flip, setFlip] = useState<FlipState>(initialPrefs.flip);
  const [cropTransform, setCropTransform] = useState<CropTransform>(initialPrefs.cropTransform);
  const [viewTransform, setViewTransform] = useState<ViewTransform>(initialPrefs.viewTransform);
  const [activeSampleId, setActiveSampleId] = useState<string | null>(initialPrefs.activeSampleId);
  const [savedSwatches, setSavedSwatches] = useState<PickedColor[]>(initialPrefs.savedSwatches);

  const [mode, setMode] = useState<WorkspaceMode>('crop');
  const [activeTab, setActiveTab] = useState<ToolTab>('crop');
  const [sheetOpen, setSheetOpen] = useState<boolean>(false);
  const [zoomPanLocked, setZoomPanLocked] = useState<boolean>(false);
  const [uiHidden, setUiHidden] = useState<boolean>(false);
  const [imagePickerOpen, setImagePickerOpen] = useState<boolean>(false);
  const [isFilterDragging, setIsFilterDragging] = useState<boolean>(false);

  const [lightboxMode, setLightboxMode] = useState<boolean>(false);
  const [lightboxWhiteBackdrop, setLightboxWhiteBackdrop] = useState<boolean>(true);
  const [wakeLockEnabled, setWakeLockEnabled] = useState<boolean>(false);
  const wakeLockSentinelRef = useRef<WakeLockSentinel | null>(null);

  const [arCameraActive, setArCameraActive] = useState<boolean>(false);
  const [arOpacity, setArOpacity] = useState<number>(0.45);
  const [arError, setArError] = useState<string | null>(null);
  const [arStream, setArStream] = useState<MediaStream | null>(null);

  const [sourceCanvas, setSourceCanvas] = useState<HTMLCanvasElement | null>(null);
  const [isLoadingImage, setIsLoadingImage] = useState<boolean>(true);
  const [imageError, setImageError] = useState<string | null>(null);
  const [pickedColor, setPickedColor] = useState<PickedColor | null>(null);

  // Sync dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Detect iPad standalone PWA mode to clear iPadOS window controls (close/minimize/expand)
  useEffect(() => {
    const root = document.documentElement;
    const ua = navigator.userAgent;
    const isIPad =
      /iPad/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    const mqStandalone = window.matchMedia('(display-mode: standalone)');
    const mqFullscreen = window.matchMedia('(display-mode: fullscreen)');

    const syncClass = () => {
      const isStandalone =
        mqStandalone.matches ||
        mqFullscreen.matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
      root.classList.toggle('standalone-ipad', isIPad && isStandalone);
    };

    syncClass();
    mqStandalone.addEventListener?.('change', syncClass);
    mqFullscreen.addEventListener?.('change', syncClass);
    return () => {
      mqStandalone.removeEventListener?.('change', syncClass);
      mqFullscreen.removeEventListener?.('change', syncClass);
      root.classList.remove('standalone-ipad');
    };
  }, []);

  // Ensure dragging mode always settles back to full resolution even if pointer leaves slider
  useEffect(() => {
    if (!isFilterDragging) return;
    const settle = () => setIsFilterDragging(false);
    window.addEventListener('pointerup', settle);
    window.addEventListener('pointercancel', settle);
    window.addEventListener('touchend', settle);
    window.addEventListener('touchcancel', settle);
    window.addEventListener('blur', settle);
    return () => {
      window.removeEventListener('pointerup', settle);
      window.removeEventListener('pointercancel', settle);
      window.removeEventListener('touchend', settle);
      window.removeEventListener('touchcancel', settle);
      window.removeEventListener('blur', settle);
    };
  }, [isFilterDragging]);

  // Persist workspace preferences (debounced so dragging sliders never stalls)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      savePreferences({
        theme,
        paper,
        grid,
        analysis: {
          grayscale: analysis.grayscale,
          posterizeLevels: analysis.posterizeLevels,
          thresholdBias: analysis.thresholdBias,
          blurRadius: analysis.blurRadius,
          sampleSize: analysis.sampleSize,
          limitedPalette: analysis.limitedPalette,
          randomChallenge: analysis.randomChallenge,
          watercolor: analysis.watercolor,
        },
        flip,
        cropTransform,
        viewTransform,
        activeSampleId,
        savedSwatches,
      });
    }, 200);
    return () => window.clearTimeout(timer);
  }, [
    theme,
    paper,
    grid,
    analysis.grayscale,
    analysis.posterizeLevels,
    analysis.thresholdBias,
    analysis.blurRadius,
    analysis.sampleSize,
    analysis.limitedPalette,
    analysis.randomChallenge,
    analysis.watercolor,
    flip,
    cropTransform,
    viewTransform,
    activeSampleId,
    savedSwatches,
  ]);

  // Restore last custom image or load initial sample
  useEffect(() => {
    let cancelled = false;
    async function initImage() {
      setIsLoadingImage(true);
      setImageError(null);
      try {
        if (!initialPrefs.activeSampleId) {
          const customData = await loadCustomImageDataUrl();
          if (customData && !cancelled) {
            const res = await loadAndDownsampleFromSrc(customData);
            if (!cancelled) {
              setSourceCanvas(res.canvas);
              setIsLoadingImage(false);
              return;
            }
          }
        }
        const sample =
          SAMPLE_REFERENCES.find((s) => s.id === initialPrefs.activeSampleId) ??
          SAMPLE_REFERENCES[0];
        const res = await loadAndDownsampleFromSrc(sample.src);
        if (!cancelled) {
          setSourceCanvas(res.canvas);
          setActiveSampleId(sample.id);
        }
      } catch {
        if (!cancelled) {
          setImageError('레퍼런스 이미지를 불러오지 못했습니다.');
        }
      } finally {
        if (!cancelled) setIsLoadingImage(false);
      }
    }
    initImage();
    return () => {
      cancelled = true;
    };
  }, [initialPrefs.activeSampleId]);

  // Cached offscreen filter pipeline (fast 640px preview while dragging sliders, full 2048px on release)
  const filteredCanvas = useMemo(() => {
    if (!sourceCanvas) return null;
    return computeFilteredCanvas(
      sourceCanvas,
      {
        grayscale: analysis.grayscale,
        posterizeLevels: analysis.posterizeLevels,
        thresholdBias: analysis.thresholdBias,
        blurRadius: analysis.blurRadius,
        limitedPalette: analysis.limitedPalette,
        randomChallenge: analysis.randomChallenge,
        watercolor: analysis.watercolor,
      },
      isFilterDragging ? MAX_PREVIEW_EDGE : undefined,
    );
  }, [
    sourceCanvas,
    analysis.grayscale,
    analysis.posterizeLevels,
    analysis.thresholdBias,
    analysis.blurRadius,
    analysis.limitedPalette,
    analysis.randomChallenge,
    analysis.watercolor,
    isFilterDragging,
  ]);

  // AR Camera stream lifecycle
  const stopArCamera = useCallback(() => {
    setArStream((prev) => {
      if (prev) {
        prev.getTracks().forEach((t) => t.stop());
      }
      return null;
    });
    setArCameraActive(false);
  }, []);

  const handleToggleArCamera = async () => {
    if (arCameraActive) {
      stopArCamera();
      return;
    }
    setArError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setArError('이 브라우저에서는 카메라 API를 사용할 수 없습니다.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      setArStream(stream);
      setArCameraActive(true);
    } catch {
      setArError('카메라 권한이 거부되었거나 연결된 카메라를 찾을 수 없습니다.');
      setArCameraActive(false);
    }
  };

  useEffect(() => {
    return () => {
      if (arStream) {
        arStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [arStream]);

  // Wake Lock management
  const wakeLockSupported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;

  const requestWakeLock = useCallback(async () => {
    if (!wakeLockSupported) return;
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinelRef.current = sentinel;
      setWakeLockEnabled(true);
      sentinel.addEventListener('release', () => {
        setWakeLockEnabled(false);
        wakeLockSentinelRef.current = null;
      });
    } catch {
      setWakeLockEnabled(false);
    }
  }, [wakeLockSupported]);

  const releaseWakeLock = useCallback(async () => {
    if (wakeLockSentinelRef.current) {
      try {
        await wakeLockSentinelRef.current.release();
      } catch {
        // Ignore release error
      }
      wakeLockSentinelRef.current = null;
    }
    setWakeLockEnabled(false);
  }, []);

  const handleToggleWakeLock = () => {
    if (wakeLockEnabled) {
      releaseWakeLock();
    } else {
      requestWakeLock();
    }
  };

  // Handle file upload
  const handleSelectFile = async (file: File) => {
    setIsLoadingImage(true);
    setImageError(null);
    try {
      const res = await loadAndDownsampleFile(file);
      setSourceCanvas(res.canvas);
      setActiveSampleId(null);
      setCropTransform({ offsetX: 0, offsetY: 0, scale: 1 });
      setViewTransform({ panX: 0, panY: 0, zoom: 1 });
      await saveCustomImageDataUrl(res.dataUrl);
    } catch {
      setImageError('선택한 이미지 파일을 처리할 수 없습니다.');
    } finally {
      setIsLoadingImage(false);
    }
  };

  // Handle sample change
  const handleSelectSample = async (sample: SampleReference) => {
    setIsLoadingImage(true);
    setImageError(null);
    try {
      const res = await loadAndDownsampleFromSrc(sample.src);
      setSourceCanvas(res.canvas);
      setActiveSampleId(sample.id);
      setCropTransform({ offsetX: 0, offsetY: 0, scale: 1 });
      setViewTransform({ panX: 0, panY: 0, zoom: 1 });
      await saveCustomImageDataUrl(null);
    } catch {
      setImageError('샘플 이미지를 불러오지 못했습니다.');
    } finally {
      setIsLoadingImage(false);
    }
  };

  // Handle mode change (clear eyedropper if entering crop mode)
  const handleModeChange = (nextMode: WorkspaceMode) => {
    setMode(nextMode);
    if (nextMode === 'crop' && analysis.eyedropperActive) {
      setAnalysis((prev) => ({ ...prev, eyedropperActive: false }));
    }
  };

  // Quick crop fit actions
  const handleFitCrop = (fitMode: 'cover' | 'contain' | 'reset') => {
    if (!sourceCanvas || fitMode === 'reset' || fitMode === 'cover') {
      setCropTransform({ offsetX: 0, offsetY: 0, scale: 1 });
      return;
    }
    // Fit entire image inside drawable inner frame (accounting for grid margin)
    const imgRatio = sourceCanvas.width / sourceCanvas.height;
    const effMargin = getEffectiveMarginMm(paper.widthMm, paper.heightMm, grid.marginMm);
    const innerW = Math.max(10, paper.widthMm - 2 * effMargin);
    const innerH = Math.max(10, paper.heightMm - 2 * effMargin);
    const paperRatio = innerW / innerH;
    const scaleRatio =
      imgRatio > paperRatio ? paperRatio / imgRatio : imgRatio / paperRatio;
    setCropTransform({
      offsetX: 0,
      offsetY: 0,
      scale: Math.max(0.3, Math.min(1, scaleRatio)),
    });
  };

  const handleSaveSwatch = (color: PickedColor) => {
    setSavedSwatches((prev) => {
      if (prev.some((c) => c.hex === color.hex)) return prev;
      return [color, ...prev].slice(0, 8);
    });
  };

  const handleRemoveSwatch = (hex: string) => {
    setSavedSwatches((prev) => prev.filter((c) => c.hex !== hex));
  };

  const handleColorPick = useCallback((color: PickedColor) => {
    setPickedColor(color);
  }, []);

  const handleEnterLightbox = () => {
    stopArCamera();
    setAnalysis((prev) => ({ ...prev, eyedropperActive: false }));
    setLightboxMode(true);
    setSheetOpen(false);
    if (!wakeLockEnabled && wakeLockSupported) {
      requestWakeLock();
    }
  };

  const handleTabClick = (tab: ToolTab) => {
    if (tab === 'crop') {
      setMode('crop');
    }
    if (activeTab === tab && sheetOpen) {
      setSheetOpen(false);
    } else {
      setActiveTab(tab);
      setSheetOpen(true);
    }
  };

  const tabs: { id: ToolTab; label: string; icon: React.ReactNode }[] = [
    { id: 'crop', label: '비율·크롭', icon: <Crop className="w-5 h-5" /> },
    { id: 'grid', label: '그리드', icon: <Grid3x3 className="w-5 h-5" /> },
    { id: 'value', label: '명암·색상', icon: <Contrast className="w-5 h-5" /> },
    { id: 'lightbox', label: '작업·설정', icon: <SlidersHorizontal className="w-5 h-5" /> },
  ];

  const showChrome = !uiHidden && !lightboxMode;
  const isViewModified =
    mode === 'sketch' &&
    (Math.abs(viewTransform.zoom - 1) > 0.02 ||
      Math.abs(viewTransform.panX) > 4 ||
      Math.abs(viewTransform.panY) > 4);

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col bg-[#F5F5F7] dark:bg-[#141416] text-[#18181B] dark:text-[#F5F5F7]">
      {/* Top Quick Action Bar */}
      {showChrome && (
        <TopActionBar
          mode={mode}
          flip={flip}
          zoomPanLocked={zoomPanLocked}
          zoomPercent={Math.round(viewTransform.zoom * 100)}
          onOpenImagePicker={() => setImagePickerOpen(true)}
          onModeChange={handleModeChange}
          onToggleFlipH={() => setFlip((f) => ({ ...f, horizontal: !f.horizontal }))}
          onToggleFlipV={() => setFlip((f) => ({ ...f, vertical: !f.vertical }))}
          onToggleZoomLock={() => setZoomPanLocked((l) => !l)}
          onHideUI={() => setUiHidden(true)}
        />
      )}

      {/* Main Workspace Area */}
      <div className="relative flex-1 min-h-0 flex overflow-hidden">
        {/* Central Interactive Canvas */}
        <main className="relative flex-1 min-w-0 h-full overflow-hidden">
          <CanvasStage
            sourceCanvas={sourceCanvas}
            filteredCanvas={filteredCanvas}
            paper={paper}
            grid={grid}
            mode={mode}
            flip={flip}
            cropTransform={cropTransform}
            viewTransform={viewTransform}
            zoomPanLocked={zoomPanLocked}
            eyedropperActive={analysis.eyedropperActive}
            sampleSize={analysis.sampleSize}
            lightboxMode={lightboxMode}
            lightboxWhiteBackdrop={lightboxWhiteBackdrop}
            uiHidden={uiHidden}
            sheetOpen={sheetOpen}
            arCameraActive={arCameraActive}
            arOpacity={arOpacity}
            arStream={arStream}
            isDarkTheme={theme === 'dark'}
            onCropChange={setCropTransform}
            onViewChange={setViewTransform}
            onColorPick={handleColorPick}
          />

          {/* Loading / Error State */}
          {isLoadingImage && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-xs pointer-events-none">
              <div className="px-4 py-2.5 rounded-xl bg-zinc-900/90 text-zinc-100 text-xs font-medium shadow-lg">
                이미지 최적화 중...
              </div>
            </div>
          )}
          {imageError && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-xl bg-rose-950/90 text-rose-100 border border-rose-500/40 text-xs shadow-lg">
              {imageError}
            </div>
          )}

          {/* Contextual View Reset button on canvas when zoomed or panned in Draw mode */}
          {showChrome && isViewModified && (
            <button
              type="button"
              onClick={() => setViewTransform({ panX: 0, panY: 0, zoom: 1 })}
              className="absolute top-3 left-3 z-20 min-h-[36px] px-2.5 rounded-lg bg-zinc-900/80 text-zinc-100 border border-white/15 backdrop-blur-md shadow-md flex items-center gap-1.5 text-[11px] font-mono-tabular hover:bg-zinc-900 transition-colors cursor-pointer"
              title="화면 확대·이동 100%로 되돌리기"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{Math.round(viewTransform.zoom * 100)}% · 원래대로</span>
            </button>
          )}

          {/* Fixed-coordinate Restore UI Button when Clean View is active */}
          {uiHidden && !lightboxMode && (
            <button
              type="button"
              onClick={() => setUiHidden(false)}
              title="툴바 다시 보기"
              className="clean-view-restore fixed z-40 min-w-[44px] min-h-[44px] px-3 rounded-full bg-zinc-900/75 text-zinc-100 border border-white/15 backdrop-blur-md shadow-lg flex items-center gap-1.5 text-xs font-medium hover:bg-zinc-900 transition-colors cursor-pointer"
            >
              <EyeOff className="w-4 h-4" />
              <span>UI 보기</span>
            </button>
          )}
        </main>

        {/* Desktop Side Inspector (lg: and above, hidden in Clean View & Lightbox) */}
        {showChrome && (
          <aside className="hidden lg:flex flex-col w-[360px] shrink-0 border-l border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#1C1C20]">
            {/* Desktop 4-Tab Header */}
            <div className="grid grid-cols-4 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
              {tabs.map((t) => {
                const isActive = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      if (t.id === 'crop') setMode('crop');
                      setActiveTab(t.id);
                    }}
                    className={`min-h-[54px] px-2 flex flex-col items-center justify-center gap-1 border-b-2 transition-colors cursor-pointer ${
                      isActive
                        ? 'border-zinc-900 dark:border-zinc-100 text-zinc-950 dark:text-zinc-50 bg-zinc-50 dark:bg-zinc-900/40'
                        : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                    }`}
                  >
                    {t.icon}
                    <span className="text-[11px] font-medium whitespace-nowrap">{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Desktop Inspector Body */}
            <div className="flex-1 overflow-y-auto p-4">
              <ToolPanels
                activeTab={activeTab}
                paper={paper}
                grid={grid}
                analysis={analysis}
                pickedColor={pickedColor}
                savedSwatches={savedSwatches}
                theme={theme}
                wakeLockEnabled={wakeLockEnabled}
                wakeLockSupported={wakeLockSupported}
                lightboxWhiteBackdrop={lightboxWhiteBackdrop}
                arCameraActive={arCameraActive}
                arOpacity={arOpacity}
                arError={arError}
                onPaperChange={setPaper}
                onGridChange={setGrid}
                onAnalysisChange={setAnalysis}
                onSaveSwatch={handleSaveSwatch}
                onRemoveSwatch={handleRemoveSwatch}
                onSelectSwatch={(sw) => setPickedColor(sw)}
                onFitCrop={handleFitCrop}
                onEnterLightbox={handleEnterLightbox}
                onToggleWakeLock={handleToggleWakeLock}
                onToggleTheme={() => setTheme((th) => (th === 'dark' ? 'light' : 'dark'))}
                onToggleLightboxWhite={() => setLightboxWhiteBackdrop((b) => !b)}
                onToggleArCamera={handleToggleArCamera}
                onArOpacityChange={setArOpacity}
                onFilterDragChange={setIsFilterDragging}
              />
            </div>
          </aside>
        )}
      </div>

      {/* Mobile/Tablet Docked Tool Sheet (resizes main canvas cleanly above it instead of covering the drawing) */}
      {showChrome && sheetOpen && (
        <div className="lg:hidden relative z-30 shrink-0 max-h-[38dvh] flex flex-col bg-white/95 dark:bg-[#1C1C20]/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800 shadow-lg">
          <div className="flex items-center justify-between px-4 py-1.5 border-b border-zinc-200/70 dark:border-zinc-800/80 shrink-0">
            <span className="text-xs font-semibold">
              {tabs.find((t) => t.id === activeTab)?.label}
            </span>
            <button
              type="button"
              onClick={() => setSheetOpen(false)}
              className="min-w-[40px] min-h-[36px] flex items-center justify-end text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
              aria-label="패널 접기"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>
          <div className="overflow-y-auto p-3.5">
            <ToolPanels
              activeTab={activeTab}
              paper={paper}
              grid={grid}
              analysis={analysis}
              pickedColor={pickedColor}
              savedSwatches={savedSwatches}
              theme={theme}
              wakeLockEnabled={wakeLockEnabled}
              wakeLockSupported={wakeLockSupported}
              lightboxWhiteBackdrop={lightboxWhiteBackdrop}
              arCameraActive={arCameraActive}
              arOpacity={arOpacity}
              arError={arError}
              onPaperChange={setPaper}
              onGridChange={setGrid}
              onAnalysisChange={setAnalysis}
              onSaveSwatch={handleSaveSwatch}
              onRemoveSwatch={handleRemoveSwatch}
              onSelectSwatch={(sw) => setPickedColor(sw)}
              onFitCrop={handleFitCrop}
              onEnterLightbox={handleEnterLightbox}
              onToggleWakeLock={handleToggleWakeLock}
              onToggleTheme={() => setTheme((th) => (th === 'dark' ? 'light' : 'dark'))}
              onToggleLightboxWhite={() => setLightboxWhiteBackdrop((b) => !b)}
              onToggleArCamera={handleToggleArCamera}
              onArOpacityChange={setArOpacity}
              onFilterDragChange={setIsFilterDragging}
            />
          </div>
        </div>
      )}

      {/* Mobile/Tablet Bottom 4-Tab Dock */}
      {showChrome && (
        <nav
          aria-label="드로잉 도구 탭"
          className="lg:hidden relative z-30 shrink-0 grid grid-cols-4 h-15 pb-safe bg-white/95 dark:bg-[#1C1C20]/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800"
        >
          {tabs.map((t) => {
            const isActive = activeTab === t.id && sheetOpen;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleTabClick(t.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-zinc-950 dark:text-zinc-50'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                {t.icon}
                <span className="text-[11px] font-medium whitespace-nowrap">{t.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Image Picker Modal */}
      <ImagePickerModal
        isOpen={imagePickerOpen}
        activeSampleId={activeSampleId}
        onClose={() => setImagePickerOpen(false)}
        onSelectFile={handleSelectFile}
        onSelectSample={handleSelectSample}
      />

      {/* Lightbox Touch-Lock Overlay */}
      <LightboxOverlay active={lightboxMode} onUnlock={() => setLightboxMode(false)} />

      {/* Offline Status Indicator */}
      <OfflineIndicator />
    </div>
  );
};

export default App;
