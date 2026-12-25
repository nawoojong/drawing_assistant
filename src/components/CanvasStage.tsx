import React, { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';
import { GRID_COLOR_MAP } from '../constants/presets';
import {
  CropTransform,
  FlipState,
  GridSettings,
  PaperSettings,
  PickedColor,
  SampleRadius,
  ViewTransform,
  WorkspaceMode,
} from '../types';
import { getColLabel, getEffectiveMarginMm } from '../utils/gridMath';
import { samplePixelColor } from '../utils/imageProcessing';

interface CanvasStageProps {
  sourceCanvas: HTMLCanvasElement | null;
  filteredCanvas: HTMLCanvasElement | null;
  paper: PaperSettings;
  grid: GridSettings;
  mode: WorkspaceMode;
  flip: FlipState;
  cropTransform: CropTransform;
  viewTransform: ViewTransform;
  zoomPanLocked: boolean;
  eyedropperActive: boolean;
  sampleSize: SampleRadius;
  lightboxMode: boolean;
  lightboxWhiteBackdrop: boolean;
  uiHidden?: boolean;
  sheetOpen?: boolean;
  arCameraActive: boolean;
  arOpacity: number;
  arStream: MediaStream | null;
  isDarkTheme: boolean;
  onCropChange: (next: CropTransform) => void;
  onViewChange: (next: ViewTransform) => void;
  onColorPick: (color: PickedColor, commit?: boolean) => void;
}

interface PointerPos {
  x: number;
  y: number;
}

interface LoupeState {
  screenX: number;
  screenY: number;
  canvasX: number;
  canvasY: number;
  color: PickedColor;
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  sourceCanvas,
  filteredCanvas,
  paper,
  grid,
  mode,
  flip,
  cropTransform,
  viewTransform,
  zoomPanLocked,
  eyedropperActive,
  sampleSize,
  lightboxMode,
  lightboxWhiteBackdrop,
  uiHidden = false,
  sheetOpen = false,
  arCameraActive,
  arOpacity,
  arStream,
  isDarkTheme,
  onCropChange,
  onViewChange,
  onColorPick,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [size, setSize] = useState<{ w: number; h: number; dpr: number }>({
    w: 800,
    h: 600,
    dpr: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2.5) : 1,
  });
  const [loupe, setLoupe] = useState<LoupeState | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (arCameraActive && arStream) {
      video.srcObject = arStream;
      video.play().catch(() => {});
    } else {
      video.srcObject = null;
    }
  }, [arCameraActive, arStream]);

  const pointersRef = useRef<Map<number, PointerPos>>(new Map());
  const lastPinchDistRef = useRef<number | null>(null);
  const lastPinchMidRef = useRef<PointerPos | null>(null);

  const measureContainer = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    if (rect.width > 0 && rect.height > 0) {
      setSize((prev) =>
        Math.abs(prev.w - rect.width) < 0.25 &&
        Math.abs(prev.h - rect.height) < 0.25 &&
        prev.dpr === dpr
          ? prev
          : { w: rect.width, h: rect.height, dpr },
      );
    }
  }, []);

  // Measure container cleanly and keep DPR synced across iPad fullscreen/window transitions
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let settleTimer: number | null = null;
    const scheduleMeasure = () => {
      measureContainer();
      if (settleTimer !== null) window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(measureContainer, 150);
    };

    measureContainer();
    const ro = new ResizeObserver(measureContainer);
    ro.observe(el);
    window.addEventListener('resize', scheduleMeasure);
    window.addEventListener('orientationchange', scheduleMeasure);
    window.visualViewport?.addEventListener('resize', scheduleMeasure);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('orientationchange', scheduleMeasure);
      window.visualViewport?.removeEventListener('resize', scheduleMeasure);
      if (settleTimer !== null) window.clearTimeout(settleTimer);
    };
  }, [measureContainer]);

  // Synchronously re-measure whenever chrome (top bar, sidebar, bottom sheet, lightbox) toggles
  useLayoutEffect(() => {
    measureContainer();
    const rafId = window.requestAnimationFrame(measureContainer);
    const settleId = window.setTimeout(measureContainer, 120);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleId);
    };
  }, [uiHidden, sheetOpen, lightboxMode, measureContainer]);

  // Compute paper crop frame geometry and drawable inner area (accounting for grid margin)
  const getFrameGeometry = useCallback(
    (viewportW?: number, viewportH?: number) => {
      const vw = viewportW && viewportW > 0 ? viewportW : size.w;
      const vh = viewportH && viewportH > 0 ? viewportH : size.h;
      const paperRatio = Math.max(0.1, paper.widthMm / Math.max(1, paper.heightMm));
      const pad = vw < 640 ? 28 : 56;
      const availW = Math.max(120, vw - pad);
      const availH = Math.max(120, vh - pad);

      let frameW = availW;
      let frameH = frameW / paperRatio;
      if (frameH > availH) {
        frameH = availH;
        frameW = frameH * paperRatio;
      }

      const frameX = (vw - frameW) / 2;
      const frameY = (vh - frameH) / 2;

      const effMarginMm = getEffectiveMarginMm(paper.widthMm, paper.heightMm, grid.marginMm ?? 0);
      const marginPx = (effMarginMm / Math.max(1, paper.widthMm)) * frameW;
      const innerX = frameX + marginPx;
      const innerY = frameY + marginPx;
      const innerW = Math.max(10, frameW - 2 * marginPx);
      const innerH = Math.max(10, frameH - 2 * marginPx);

      return { frameX, frameY, frameW, frameH, innerX, innerY, innerW, innerH, marginPx };
    },
    [paper.widthMm, paper.heightMm, grid.marginMm, size.w, size.h],
  );

  // Compute image placement inside the unzoomed frame
  const getImageBaseRect = useCallback(
    (imgW: number, imgH: number, frameX: number, frameY: number, frameW: number, frameH: number) => {
      // Cover-fit scale so scale=1 fills the paper frame cleanly
      const coverScale = Math.max(frameW / imgW, frameH / imgH);
      const drawW = imgW * coverScale * cropTransform.scale;
      const drawH = imgH * coverScale * cropTransform.scale;
      const centerX = frameX + frameW / 2 + cropTransform.offsetX * frameW;
      const centerY = frameY + frameH / 2 + cropTransform.offsetY * frameH;
      return {
        x: centerX - drawW / 2,
        y: centerY - drawH / 2,
        w: drawW,
        h: drawH,
      };
    },
    [cropTransform],
  );

  // Map screen coordinates (relative to canvas top-left) -> source image pixel coordinates
  const sampleAtScreenPoint = useCallback(
    (sx: number, sy: number, commit: boolean) => {
      const displayCanvas = filteredCanvas ?? sourceCanvas;
      const colorCanvas = sourceCanvas ?? filteredCanvas;
      if (!displayCanvas || !colorCanvas) return;

      const { innerX, innerY, innerW, innerH } = getFrameGeometry();
      const centerX = size.w / 2;
      const centerY = size.h / 2;

      // Invert viewTransform when in sketch mode (crop mode uses zoom=1, pan=0)
      const activeZoom = mode === 'sketch' ? viewTransform.zoom : 1;
      const activePanX = mode === 'sketch' ? viewTransform.panX : 0;
      const activePanY = mode === 'sketch' ? viewTransform.panY : 0;

      const localX = (sx - centerX - activePanX) / activeZoom + centerX;
      const localY = (sy - centerY - activePanY) / activeZoom + centerY;

      // Invert flip within inner drawable frame
      const frameCenterX = innerX + innerW / 2;
      const frameCenterY = innerY + innerH / 2;
      const unflippedX = flip.horizontal ? 2 * frameCenterX - localX : localX;
      const unflippedY = flip.vertical ? 2 * frameCenterY - localY : localY;

      const rect = getImageBaseRect(
        colorCanvas.width,
        colorCanvas.height,
        innerX,
        innerY,
        innerW,
        innerH,
      );

      const u = (unflippedX - rect.x) / rect.w;
      const v = (unflippedY - rect.y) / rect.h;

      if (u < 0 || u > 1 || v < 0 || v > 1) {
        setLoupe(null);
        return;
      }

      const px = u * colorCanvas.width;
      const py = v * colorCanvas.height;
      const picked = samplePixelColor(colorCanvas, px, py, sampleSize);
      if (picked) {
        setLoupe({
          screenX: sx,
          screenY: sy,
          canvasX: px,
          canvasY: py,
          color: picked,
        });
        onColorPick(picked, commit);
      }
    },
    [
      filteredCanvas,
      sourceCanvas,
      getFrameGeometry,
      size.w,
      size.h,
      mode,
      viewTransform.zoom,
      viewTransform.panX,
      viewTransform.panY,
      flip.horizontal,
      flip.vertical,
      getImageBaseRect,
      sampleSize,
      onColorPick,
    ],
  );

  // Main render loop (useLayoutEffect ensures buffer matches CSS box before browser paint)
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const el = containerRef.current;
    if (!canvas) return;
    const liveRect = el?.getBoundingClientRect();
    const liveW = liveRect && liveRect.width > 0 ? liveRect.width : size.w;
    const liveH = liveRect && liveRect.height > 0 ? liveRect.height : size.h;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const targetW = Math.max(1, Math.round(liveW * dpr));
    const targetH = Math.max(1, Math.round(liveH * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // Match exact buffer-to-CSS ratio so non-integer DPR rounding never stretches the image
    ctx.setTransform(targetW / liveW, 0, 0, targetH / liveH, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Clear stage background
    ctx.clearRect(0, 0, liveW, liveH);
    if (lightboxMode && lightboxWhiteBackdrop) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, liveW, liveH);
    }

    const activeImg = filteredCanvas ?? sourceCanvas;
    const { frameX, frameY, frameW, frameH, innerX, innerY, innerW, innerH, marginPx } =
      getFrameGeometry(liveW, liveH);

    const activeZoom = mode === 'sketch' ? viewTransform.zoom : 1;
    const activePanX = mode === 'sketch' ? viewTransform.panX : 0;
    const activePanY = mode === 'sketch' ? viewTransform.panY : 0;

    ctx.save();
    // Apply viewport zoom & pan in sketch mode
    ctx.translate(liveW / 2 + activePanX, liveH / 2 + activePanY);
    ctx.scale(activeZoom, activeZoom);
    ctx.translate(-liveW / 2, -liveH / 2);

    // In Crop mode, draw dimmed full image outside crop frame so user sees framing context
    if (activeImg && mode === 'crop') {
      const rect = getImageBaseRect(activeImg.width, activeImg.height, innerX, innerY, innerW, innerH);
      ctx.save();
      ctx.globalAlpha = 0.26;
      ctx.translate(innerX + innerW / 2, innerY + innerH / 2);
      ctx.scale(flip.horizontal ? -1 : 1, flip.vertical ? -1 : 1);
      ctx.translate(-(innerX + innerW / 2), -(innerY + innerH / 2));
      ctx.drawImage(activeImg, rect.x, rect.y, rect.w, rect.h);
      ctx.restore();
    }

    // Paper drop shadow & margin mat border (skip opaque fill in AR mode so camera stays visible)
    if (!arCameraActive) {
      ctx.save();
      ctx.shadowColor = isDarkTheme ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.14)';
      ctx.shadowBlur = 24 / activeZoom;
      ctx.shadowOffsetY = 6 / activeZoom;
      if (marginPx > 0.5) {
        // Draw outer paper mat ring (semi-transparent in crop mode so context stays faintly visible)
        const matColor =
          lightboxMode && lightboxWhiteBackdrop
            ? '#FFFFFF'
            : mode === 'crop'
              ? isDarkTheme
                ? 'rgba(28, 28, 32, 0.72)'
                : 'rgba(250, 248, 244, 0.78)'
              : isDarkTheme
                ? '#27272C'
                : '#FAF8F4';
        ctx.fillStyle = matColor;
        ctx.beginPath();
        ctx.rect(frameX, frameY, frameW, frameH);
        ctx.rect(innerX, innerY, innerW, innerH);
        ctx.fill('evenodd');

        // Fill inner drawing base cleanly
        ctx.shadowColor = 'transparent';
        ctx.fillStyle =
          lightboxMode && lightboxWhiteBackdrop ? '#FFFFFF' : isDarkTheme ? '#18181B' : '#E4E4E7';
        ctx.fillRect(innerX, innerY, innerW, innerH);
      } else {
        ctx.fillStyle =
          lightboxMode && lightboxWhiteBackdrop ? '#FFFFFF' : isDarkTheme ? '#18181B' : '#E4E4E7';
        ctx.fillRect(frameX, frameY, frameW, frameH);
      }
      ctx.restore();
    }

    // Clip to inner drawable area (inside margin border)
    ctx.save();
    ctx.beginPath();
    ctx.rect(innerX, innerY, innerW, innerH);
    ctx.clip();

    if (activeImg) {
      const rect = getImageBaseRect(activeImg.width, activeImg.height, innerX, innerY, innerW, innerH);
      ctx.save();
      if (arCameraActive) {
        ctx.globalAlpha = arOpacity;
      }
      ctx.translate(innerX + innerW / 2, innerY + innerH / 2);
      ctx.scale(flip.horizontal ? -1 : 1, flip.vertical ? -1 : 1);
      ctx.translate(-(innerX + innerW / 2), -(innerY + innerH / 2));
      ctx.drawImage(activeImg, rect.x, rect.y, rect.w, rect.h);
      ctx.restore();
    }

    // Draw Grid & Guidelines inside clipped inner frame
    const colorInfo = GRID_COLOR_MAP[grid.colorPreset] ?? GRID_COLOR_MAP['dual-white'];
    const strokeColor = colorInfo.stroke;
    const baseAlpha = grid.opacity;
    const lw = grid.lineWidth / Math.max(1, activeZoom * 0.65);

    const drawStrokeSet = (drawPaths: () => void, alphaScale = 1, dashed = false) => {
      ctx.save();
      if (dashed) {
        ctx.setLineDash([5 / activeZoom, 4 / activeZoom]);
      }
      if (grid.dualContrast) {
        ctx.beginPath();
        drawPaths();
        ctx.strokeStyle = strokeColor === '#18181B' ? 'rgba(255,255,255,0.65)' : 'rgba(0,0,0,0.6)';
        ctx.globalAlpha = baseAlpha * alphaScale * 0.85;
        ctx.lineWidth = lw + 1.6 / Math.max(1, activeZoom * 0.65);
        ctx.stroke();
      }
      ctx.beginPath();
      drawPaths();
      ctx.strokeStyle = strokeColor;
      ctx.globalAlpha = baseAlpha * alphaScale;
      ctx.lineWidth = lw;
      ctx.stroke();
      ctx.restore();
    };

    if (grid.type !== 'none') {
      const cols = grid.type === 'square' ? Math.max(1, grid.squareCols) : Math.max(1, grid.dividedCols);
      const stepX = innerW / cols;
      const stepY = grid.type === 'square' ? stepX : innerH / Math.max(1, grid.dividedRows);

      const numRowsVisible =
        grid.type === 'square' ? Math.floor(innerH / stepY + 1e-4) : Math.max(1, grid.dividedRows);
      const maxGridY = grid.type === 'square' ? Math.min(innerH, numRowsVisible * stepY) : innerH;

      // Cell diagonals (X)
      if (grid.showDiagonals) {
        drawStrokeSet(() => {
          for (let c = 0; c < cols; c++) {
            const x0 = innerX + c * stepX;
            const x1 = x0 + stepX;
            for (let r = 0; r < numRowsVisible; r++) {
              const y0 = innerY + r * stepY;
              const y1 = y0 + stepY;
              if (y1 <= innerY + innerH + 0.5) {
                ctx.moveTo(x0, y0);
                ctx.lineTo(x1, y1);
                ctx.moveTo(x1, y0);
                ctx.lineTo(x0, y1);
              }
            }
          }
        }, 0.48);
      }

      // Primary Grid Lines
      drawStrokeSet(() => {
        for (let c = 1; c < cols; c++) {
          const x = innerX + c * stepX;
          ctx.moveTo(x, innerY);
          ctx.lineTo(x, innerY + innerH);
        }
        const totalHoriz =
          grid.type === 'square' ? Math.floor((innerH - 0.5) / stepY) : Math.max(1, grid.dividedRows) - 1;
        for (let r = 1; r <= totalHoriz; r++) {
          const y = innerY + r * stepY;
          ctx.moveTo(innerX, y);
          ctx.lineTo(innerX + innerW, y);
        }
      }, 1);

      // Remainder margin indicator for non-integer Ny in square grid
      if (grid.type === 'square' && innerH - maxGridY > 3) {
        drawStrokeSet(() => {
          ctx.moveTo(innerX, innerY + maxGridY);
          ctx.lineTo(innerX + innerW, innerY + maxGridY);
        }, 0.85, true);

        // Subtle shading on remainder strip
        ctx.save();
        ctx.fillStyle = strokeColor === '#18181B' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.16)';
        ctx.fillRect(innerX, innerY + maxGridY, innerW, innerH - maxGridY);
        ctx.restore();
      }

      // Golden Ratio (Phi) Guide
      if (grid.showGoldenRatio) {
        const phi = 0.6180339;
        const invPhi = 1 - phi;
        drawStrokeSet(() => {
          ctx.moveTo(innerX + innerW * invPhi, innerY);
          ctx.lineTo(innerX + innerW * invPhi, innerY + innerH);
          ctx.moveTo(innerX + innerW * phi, innerY);
          ctx.lineTo(innerX + innerW * phi, innerY + innerH);
          ctx.moveTo(innerX, innerY + innerH * invPhi);
          ctx.lineTo(innerX + innerW, innerY + innerH * invPhi);
          ctx.moveTo(innerX, innerY + innerH * phi);
          ctx.lineTo(innerX + innerW, innerY + innerH * phi);
        }, 0.72, true);
      }

      // Coordinate Labels (A, B, C... / 1, 2, 3...)
      if (grid.showCoordinates) {
        ctx.save();
        const fontSize = Math.max(9, Math.min(13, stepX * 0.28)) / Math.max(1, activeZoom * 0.65);
        ctx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.globalAlpha = Math.min(1, baseAlpha + 0.15);

        const padTop = 4 / activeZoom;
        for (let c = 0; c < cols; c++) {
          const cx = innerX + (c + 0.5) * stepX;
          const label = getColLabel(c);
          if (grid.dualContrast) {
            ctx.lineWidth = 2.5 / Math.max(1, activeZoom * 0.65);
            ctx.strokeStyle = strokeColor === '#18181B' ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.78)';
            ctx.strokeText(label, cx, innerY + padTop);
          }
          ctx.fillStyle = strokeColor;
          ctx.fillText(label, cx, innerY + padTop);
        }

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const padLeft = 5 / activeZoom;
        const labelRows = grid.type === 'square' ? Math.ceil(innerH / stepY) : grid.dividedRows;
        for (let r = 0; r < labelRows; r++) {
          const cy = innerY + (r + 0.5) * stepY;
          if (cy > innerY + innerH - fontSize * 0.5) break;
          const label = String(r + 1);
          if (grid.dualContrast) {
            ctx.lineWidth = 2.5 / Math.max(1, activeZoom * 0.65);
            ctx.strokeStyle = strokeColor === '#18181B' ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.78)';
            ctx.strokeText(label, innerX + padLeft, cy);
          }
          ctx.fillStyle = strokeColor;
          ctx.fillText(label, innerX + padLeft, cy);
        }
        ctx.restore();
      }
    }

    ctx.restore(); // end clip

    // Inner Margin Border Stroke (visible whenever margin > 0, crisp frame around drawable area)
    if (marginPx > 0.5) {
      if (grid.type !== 'none') {
        drawStrokeSet(() => {
          ctx.rect(innerX, innerY, innerW, innerH);
        }, 1);
      } else {
        ctx.save();
        ctx.strokeStyle = isDarkTheme ? 'rgba(255, 255, 255, 0.55)' : 'rgba(24, 24, 27, 0.55)';
        ctx.lineWidth = 1.25 / activeZoom;
        ctx.strokeRect(innerX, innerY, innerW, innerH);
        ctx.restore();
      }
    }

    // Outer Paper Frame Hairline Border + Crop Mode Corner Handles
    ctx.save();
    ctx.strokeStyle =
      mode === 'crop'
        ? isDarkTheme
          ? 'rgba(245, 245, 247, 0.9)'
          : 'rgba(24, 24, 27, 0.85)'
        : isDarkTheme
          ? 'rgba(255, 255, 255, 0.16)'
          : 'rgba(0, 0, 0, 0.14)';
    ctx.lineWidth = (mode === 'crop' ? 1.5 : 1) / activeZoom;
    ctx.strokeRect(frameX, frameY, frameW, frameH);

    if (mode === 'crop') {
      const bracketLen = 14;
      ctx.strokeStyle = isDarkTheme ? '#FFFFFF' : '#18181B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      // Top-left
      ctx.moveTo(frameX, frameY + bracketLen);
      ctx.lineTo(frameX, frameY);
      ctx.lineTo(frameX + bracketLen, frameY);
      // Top-right
      ctx.moveTo(frameX + frameW - bracketLen, frameY);
      ctx.lineTo(frameX + frameW, frameY);
      ctx.lineTo(frameX + frameW, frameY + bracketLen);
      // Bottom-left
      ctx.moveTo(frameX, frameY + frameH - bracketLen);
      ctx.lineTo(frameX, frameY + frameH);
      ctx.lineTo(frameX + bracketLen, frameY + frameH);
      // Bottom-right
      ctx.moveTo(frameX + frameW - bracketLen, frameY + frameH);
      ctx.lineTo(frameX + frameW, frameY + frameH);
      ctx.lineTo(frameX + frameW, frameY + frameH - bracketLen);
      ctx.stroke();
    }
    ctx.restore();

    ctx.restore(); // end viewport transform
  }, [
    size,
    sourceCanvas,
    filteredCanvas,
    grid,
    mode,
    flip,
    viewTransform,
    lightboxMode,
    lightboxWhiteBackdrop,
    uiHidden,
    sheetOpen,
    arCameraActive,
    arOpacity,
    isDarkTheme,
    getFrameGeometry,
    getImageBaseRect,
  ]);

  // Pointer & Gesture Handlers
  const getLocalPos = (e: React.PointerEvent<HTMLCanvasElement>): PointerPos => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (lightboxMode) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pos = getLocalPos(e);
    pointersRef.current.set(e.pointerId, pos);

    if (eyedropperActive) {
      sampleAtScreenPoint(pos.x, pos.y, false);
      return;
    }

    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      lastPinchDistRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      lastPinchMidRef.current = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (lightboxMode) return;
    const pos = getLocalPos(e);

    if (eyedropperActive) {
      if (pointersRef.current.has(e.pointerId) || e.pointerType === 'mouse') {
        sampleAtScreenPoint(pos.x, pos.y, false);
      }
      return;
    }

    if (!pointersRef.current.has(e.pointerId)) return;
    const prevPos = pointersRef.current.get(e.pointerId)!;
    pointersRef.current.set(e.pointerId, pos);

    if (pointersRef.current.size === 1) {
      const dx = pos.x - prevPos.x;
      const dy = pos.y - prevPos.y;

      if (mode === 'crop') {
        const { innerW, innerH } = getFrameGeometry();
        const dirX = flip.horizontal ? -1 : 1;
        const dirY = flip.vertical ? -1 : 1;
        onCropChange({
          ...cropTransform,
          offsetX: Math.max(-1.5, Math.min(1.5, cropTransform.offsetX + (dx * dirX) / innerW)),
          offsetY: Math.max(-1.5, Math.min(1.5, cropTransform.offsetY + (dy * dirY) / innerH)),
        });
      } else if (mode === 'sketch' && !zoomPanLocked) {
        onViewChange({
          ...viewTransform,
          panX: viewTransform.panX + dx,
          panY: viewTransform.panY + dy,
        });
      }
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };

      if (lastPinchDistRef.current && lastPinchMidRef.current && dist > 8) {
        const factor = dist / lastPinchDistRef.current;
        const midDx = mid.x - lastPinchMidRef.current.x;
        const midDy = mid.y - lastPinchMidRef.current.y;

        if (mode === 'crop') {
          const { innerW, innerH } = getFrameGeometry();
          const dirX = flip.horizontal ? -1 : 1;
          const dirY = flip.vertical ? -1 : 1;
          onCropChange({
            offsetX: Math.max(-1.5, Math.min(1.5, cropTransform.offsetX + (midDx * dirX) / innerW)),
            offsetY: Math.max(-1.5, Math.min(1.5, cropTransform.offsetY + (midDy * dirY) / innerH)),
            scale: Math.max(0.3, Math.min(6, cropTransform.scale * factor)),
          });
        } else if (mode === 'sketch' && !zoomPanLocked) {
          const nextZoom = Math.max(0.4, Math.min(8, viewTransform.zoom * factor));
          const ratio = nextZoom / viewTransform.zoom;
          const cx = size.w / 2;
          const cy = size.h / 2;
          onViewChange({
            zoom: nextZoom,
            panX: (mid.x - cx) - (mid.x - cx - viewTransform.panX) * ratio + midDx,
            panY: (mid.y - cy) - (mid.y - cy - viewTransform.panY) * ratio + midDy,
          });
        }
      }
      lastPinchDistRef.current = dist;
      lastPinchMidRef.current = mid;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (eyedropperActive && pointersRef.current.has(e.pointerId)) {
      const pos = getLocalPos(e);
      sampleAtScreenPoint(pos.x, pos.y, true);
      if (e.pointerType !== 'mouse') {
        setLoupe(null);
      }
    }
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      lastPinchDistRef.current = null;
      lastPinchMidRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (lightboxMode || eyedropperActive) return;
    const zoomFactor = e.deltaY < 0 ? 1.08 : 0.925;
    if (mode === 'crop') {
      onCropChange({
        ...cropTransform,
        scale: Math.max(0.3, Math.min(6, cropTransform.scale * zoomFactor)),
      });
    } else if (mode === 'sketch' && !zoomPanLocked) {
      const rect = e.currentTarget.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const cx = size.w / 2;
      const cy = size.h / 2;
      const nextZoom = Math.max(0.4, Math.min(8, viewTransform.zoom * zoomFactor));
      const ratio = nextZoom / viewTransform.zoom;
      onViewChange({
        zoom: nextZoom,
        panX: mx - cx - (mx - cx - viewTransform.panX) * ratio,
        panY: my - cy - (my - cy - viewTransform.panY) * ratio,
      });
    }
  };

  // Magnifier preview canvas update
  const loupeCanvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const lc = loupeCanvasRef.current;
    const colorCanvas = sourceCanvas ?? filteredCanvas;
    if (!lc || !loupe || !colorCanvas) return;
    const ctx = lc.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, lc.width, lc.height);
    const sampleSpan = 22;
    ctx.drawImage(
      colorCanvas,
      loupe.canvasX - sampleSpan / 2,
      loupe.canvasY - sampleSpan / 2,
      sampleSpan,
      sampleSpan,
      0,
      0,
      lc.width,
      lc.height,
    );
  }, [loupe, sourceCanvas, filteredCanvas]);

  const loupeOffsetY = loupe && loupe.screenY < 130 ? 72 : -92;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden touch-none select-none"
      onMouseLeave={() => {
        if (eyedropperActive) setLoupe(null);
      }}
    >
      {arCameraActive && (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 z-0 w-full h-full object-cover pointer-events-none"
        />
      )}

      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className={`absolute inset-0 z-10 w-full h-full block touch-none ${
          eyedropperActive
            ? 'cursor-crosshair'
            : mode === 'crop'
              ? 'cursor-move'
              : zoomPanLocked
                ? 'cursor-default'
                : 'cursor-grab active:cursor-grabbing'
        }`}
      />

      {/* Eyedropper Offset Magnifier Loupe */}
      {eyedropperActive && loupe && (
        <div
          className="pointer-events-none absolute z-30 flex flex-col items-center -translate-x-1/2 -translate-y-1/2"
          style={{
            left: Math.max(56, Math.min(size.w - 56, loupe.screenX)),
            top: Math.max(56, Math.min(size.h - 56, loupe.screenY + loupeOffsetY)),
          }}
        >
          <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-white shadow-xl ring-1 ring-black/40 bg-zinc-900">
            <canvas ref={loupeCanvasRef} width={80} height={80} className="w-full h-full block" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-3 h-3 border border-white shadow-[0_0_0_1px_rgba(0,0,0,0.65)]" />
            </div>
          </div>
          <div className="mt-1.5 px-2.5 py-1 rounded-md bg-zinc-950/90 text-zinc-100 border border-white/15 shadow-lg flex items-center gap-2 text-[11px] font-mono-tabular whitespace-nowrap">
            <span
              className="w-3 h-3 rounded-xs border border-white/30 shrink-0"
              style={{ backgroundColor: loupe.color.hex }}
            />
            <span>{loupe.color.hex}</span>
            <span className="text-zinc-400">V{loupe.color.v}%</span>
            <span className="text-zinc-400">S{loupe.color.s}%</span>
          </div>
        </div>
      )}
    </div>
  );
};
