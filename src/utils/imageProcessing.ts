import { LIMITED_PALETTES } from '../constants/presets';
import { AnalysisSettings, LimitedPaletteId, PickedColor, PosterizeLevel } from '../types';

export interface DownsampledImage {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  dataUrl: string;
}

const MAX_EDGE = 2880;
const MAX_FILTER_EDGE = 2048;

export async function loadAndDownsampleFromSrc(src: string): Promise<DownsampledImage> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('이미지를 불러올 수 없습니다.'));
    el.src = src;
  });

  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  const longest = Math.max(naturalW, naturalH);
  const ratio = longest > MAX_EDGE ? MAX_EDGE / longest : 1;

  const targetW = Math.max(1, Math.round(naturalW * ratio));
  const targetH = Math.max(1, Math.round(naturalH * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('2D 캔버스 컨텍스트를 초기화할 수 없습니다.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);

  let dataUrl = src;
  if (!src.startsWith('data:') && ratio < 1) {
    dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  } else if (src.startsWith('blob:') || src.startsWith('data:')) {
    dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  }

  return { canvas, width: targetW, height: targetH, dataUrl };
}

export async function loadAndDownsampleFile(file: File): Promise<DownsampledImage> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const result = await loadAndDownsampleFromSrc(objectUrl);
    const dataUrl = result.canvas.toDataURL('image/jpeg', 0.92);
    return { ...result, dataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Fast separable 2-pass box blur (applied twice approximates Gaussian squint blur smoothly across all browsers including iOS Safari).
 */
function applyBoxBlur(data: Uint8ClampedArray, width: number, height: number, radius: number) {
  if (radius < 1) return;
  const r = Math.min(28, Math.round(radius));
  const temp = new Uint8ClampedArray(data.length);
  const windowSize = r * 2 + 1;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * width * 4;
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;

    for (let i = -r; i <= r; i++) {
      const cx = Math.max(0, Math.min(width - 1, i));
      const idx = rowOffset + cx * 4;
      rSum += data[idx];
      gSum += data[idx + 1];
      bSum += data[idx + 2];
    }

    for (let x = 0; x < width; x++) {
      const outIdx = rowOffset + x * 4;
      temp[outIdx] = (rSum / windowSize) | 0;
      temp[outIdx + 1] = (gSum / windowSize) | 0;
      temp[outIdx + 2] = (bSum / windowSize) | 0;
      temp[outIdx + 3] = data[outIdx + 3];

      const removeX = Math.max(0, x - r);
      const addX = Math.min(width - 1, x + r + 1);
      const remIdx = rowOffset + removeX * 4;
      const addIdx = rowOffset + addX * 4;
      rSum += data[addIdx] - data[remIdx];
      gSum += data[addIdx + 1] - data[remIdx + 1];
      bSum += data[addIdx + 2] - data[remIdx + 2];
    }
  }

  for (let x = 0; x < width; x++) {
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;

    for (let i = -r; i <= r; i++) {
      const cy = Math.max(0, Math.min(height - 1, i));
      const idx = (cy * width + x) * 4;
      rSum += temp[idx];
      gSum += temp[idx + 1];
      bSum += temp[idx + 2];
    }

    for (let y = 0; y < height; y++) {
      const outIdx = (y * width + x) * 4;
      data[outIdx] = (rSum / windowSize) | 0;
      data[outIdx + 1] = (gSum / windowSize) | 0;
      data[outIdx + 2] = (bSum / windowSize) | 0;

      const removeY = Math.max(0, y - r);
      const addY = Math.min(height - 1, y + r + 1);
      const remIdx = (removeY * width + x) * 4;
      const addIdx = (addY * width + x) * 4;
      rSum += temp[addIdx] - temp[remIdx];
      gSum += temp[addIdx + 1] - temp[remIdx + 1];
      bSum += temp[addIdx + 2] - temp[remIdx + 2];
    }
  }
}

/**
 * Build realistic pigment mixture anchors for a limited painting palette so gradients stay smooth
 * while out-of-gamut hues compress into authentic mixable colors.
 */
function buildPaletteMixAnchors(paletteId: LimitedPaletteId): [number, number, number][] {
  const def = LIMITED_PALETTES.find((p) => p.id === paletteId);
  if (!def || def.pigments.length === 0) return [];
  const base = def.pigments.map((p) => p.rgb);
  const anchors: [number, number, number][] = [...base];

  for (let i = 0; i < base.length; i++) {
    for (let j = i + 1; j < base.length; j++) {
      const a = base[i];
      const b = base[j];
      anchors.push([
        Math.round((a[0] + b[0]) * 0.5),
        Math.round((a[1] + b[1]) * 0.5),
        Math.round((a[2] + b[2]) * 0.5),
      ]);
      anchors.push([
        Math.round(a[0] * 0.72 + b[0] * 0.28),
        Math.round(a[1] * 0.72 + b[1] * 0.28),
        Math.round(a[2] * 0.72 + b[2] * 0.28),
      ]);
      anchors.push([
        Math.round(a[0] * 0.28 + b[0] * 0.72),
        Math.round(a[1] * 0.28 + b[1] * 0.72),
        Math.round(a[2] * 0.28 + b[2] * 0.72),
      ]);
    }
  }
  return anchors;
}

export function computeFilteredCanvas(
  sourceCanvas: HTMLCanvasElement,
  analysis: Pick<
    AnalysisSettings,
    'grayscale' | 'posterizeLevels' | 'thresholdBias' | 'blurRadius' | 'limitedPalette'
  >,
): HTMLCanvasElement {
  const { grayscale, posterizeLevels, thresholdBias, blurRadius, limitedPalette } = analysis;

  // Return original high-res canvas directly when no filters are active (sharpest + zero extra memory)
  if (!grayscale && posterizeLevels === 0 && blurRadius <= 0 && limitedPalette === 'none') {
    return sourceCanvas;
  }

  const longest = Math.max(sourceCanvas.width, sourceCanvas.height);
  const filterRatio = longest > MAX_FILTER_EDGE ? MAX_FILTER_EDGE / longest : 1;
  const w = Math.max(1, Math.round(sourceCanvas.width * filterRatio));
  const h = Math.max(1, Math.round(sourceCanvas.height * filterRatio));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d', { willReadFrequently: true });
  if (!outCtx) return sourceCanvas;

  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.drawImage(sourceCanvas, 0, 0, w, h);

  const imgData = outCtx.getImageData(0, 0, w, h);
  const data = imgData.data;

  if (blurRadius > 0) {
    const scaleFactor = Math.max(w, h) / 1000;
    const scaledR = Math.max(1, Math.round(blurRadius * scaleFactor));
    applyBoxBlur(data, w, h, scaledR);
    if (scaledR > 2) {
      applyBoxBlur(data, w, h, Math.max(1, Math.round(scaledR * 0.7)));
    }
  }

  // Limited Palette Simulation (applied before grayscale/posterize if combined)
  if (limitedPalette !== 'none' && !grayscale) {
    const anchors = buildPaletteMixAnchors(limitedPalette);
    if (anchors.length > 0) {
      const aLen = anchors.length;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        let bestIdx = 0;
        let secondIdx = 0;
        let bestDist = 1e12;
        let secondDist = 1e12;

        for (let k = 0; k < aLen; k++) {
          const ar = anchors[k][0];
          const ag = anchors[k][1];
          const ab = anchors[k][2];
          const dr = r - ar;
          const dg = g - ag;
          const db = b - ab;
          const dist = 0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db;
          if (dist < bestDist) {
            secondDist = bestDist;
            secondIdx = bestIdx;
            bestDist = dist;
            bestIdx = k;
          } else if (dist < secondDist) {
            secondDist = dist;
            secondIdx = k;
          }
        }

        const w1 = 1 / (bestDist + 18);
        const w2 = 1 / (secondDist + 18);
        const wSum = w1 + w2;
        const c1 = anchors[bestIdx];
        const c2 = anchors[secondIdx];

        data[i] = Math.round((c1[0] * w1 + c2[0] * w2) / wSum);
        data[i + 1] = Math.round((c1[1] * w1 + c2[1] * w2) / wSum);
        data[i + 2] = Math.round((c1[2] * w1 + c2[2] * w2) / wSum);
      }
    }
  }

  const biasOffset = thresholdBias * 1.6;
  const levels: PosterizeLevel = posterizeLevels;

  if (grayscale || levels > 0) {
    const stepCount = levels > 0 ? levels : 0;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      if (stepCount > 0) {
        const shifted = Math.max(0, Math.min(255, lum + biasOffset));
        let quantized: number;
        if (stepCount === 2) {
          quantized = shifted >= 128 ? 248 : 16;
        } else {
          const bin = Math.min(stepCount - 1, Math.floor((shifted / 256) * stepCount));
          quantized = Math.round((bin / (stepCount - 1)) * 236 + 10);
        }

        if (grayscale || stepCount === 2) {
          data[i] = quantized;
          data[i + 1] = quantized;
          data[i + 2] = quantized;
        } else {
          const factor = lum > 1 ? quantized / lum : 0;
          data[i] = Math.min(255, Math.max(0, Math.round(r * factor)));
          data[i + 1] = Math.min(255, Math.max(0, Math.round(g * factor)));
          data[i + 2] = Math.min(255, Math.max(0, Math.round(b * factor)));
        }
      } else if (grayscale) {
        const yVal = Math.round(lum);
        data[i] = yVal;
        data[i + 1] = yVal;
        data[i + 2] = yVal;
      }
    }
  }

  outCtx.putImageData(imgData, 0, 0);
  return outCanvas;
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;

  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }

  const s = max === 0 ? 0 : Math.round((d / max) * 100);
  const v = Math.round(max * 100);
  return { h, s, v };
}

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const sn = s / 100;
  const vn = v / 100;
  const c = vn * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = vn - c;

  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (h < 60) [rp, gp, bp] = [c, x, 0];
  else if (h < 120) [rp, gp, bp] = [x, c, 0];
  else if (h < 180) [rp, gp, bp] = [0, c, x];
  else if (h < 240) [rp, gp, bp] = [0, x, c];
  else if (h < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];

  return [
    Math.round((rp + m) * 255),
    Math.round((gp + m) * 255),
    Math.round((bp + m) * 255),
  ];
}

export function samplePixelColor(
  canvas: HTMLCanvasElement,
  px: number,
  py: number,
  sampleSize: 1 | 3 | 5,
): PickedColor | null {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const half = Math.floor(sampleSize / 2);
  const x0 = Math.max(0, Math.min(canvas.width - 1, Math.round(px) - half));
  const y0 = Math.max(0, Math.min(canvas.height - 1, Math.round(py) - half));
  const x1 = Math.max(0, Math.min(canvas.width - 1, Math.round(px) + half));
  const y1 = Math.max(0, Math.min(canvas.height - 1, Math.round(py) + half));
  const sw = Math.max(1, x1 - x0 + 1);
  const sh = Math.max(1, y1 - y0 + 1);

  const imgData = ctx.getImageData(x0, y0, sw, sh).data;
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  const count = sw * sh;
  for (let i = 0; i < imgData.length; i += 4) {
    rSum += imgData[i];
    gSum += imgData[i + 1];
    bSum += imgData[i + 2];
  }

  const r = Math.round(rSum / count);
  const g = Math.round(gSum / count);
  const b = Math.round(bSum / count);
  const hex = rgbToHex(r, g, b);
  const { h, s, v } = rgbToHsv(r, g, b);
  const compHue = (h + 180) % 360;
  const compRgb = hsvToRgb(compHue, Math.max(s, 20), Math.max(v, 35));
  const compHex = rgbToHex(compRgb[0], compRgb[1], compRgb[2]);

  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  const valueStep = Math.max(1, Math.min(10, Math.round((lum / 255) * 9) + 1));

  return { hex, r, g, b, h, s, v, compHex, compRgb, valueStep };
}
