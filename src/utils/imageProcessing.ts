import {
  LIMITED_PALETTES,
  LINER_BLACK_PIGMENT,
  PAPER_WHITE_PIGMENT,
} from '../constants/presets';
import {
  AnalysisSettings,
  LimitedPaletteId,
  PalettePigment,
  PickedColor,
  PosterizeLevel,
  RandomChallengePalette,
} from '../types';

export interface DownsampledImage {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  dataUrl: string;
}

const MAX_EDGE = 2880;
const MAX_FILTER_EDGE = 2048;
export const MAX_PREVIEW_EDGE = 640;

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
  const r = Math.min(160, Math.round(radius));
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

const SRGB_TO_LINEAR = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  SRGB_TO_LINEAR[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgbByte(c: number): number {
  if (c <= 0) return 0;
  if (c >= 1) return 255;
  const s = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return Math.max(0, Math.min(255, Math.round(s * 255)));
}

function reflectanceToKS(r: number): number {
  const clamped = Math.max(0.002, Math.min(0.999, r));
  return ((1 - clamped) * (1 - clamped)) / (2 * clamped);
}

function ksToReflectance(ks: number): number {
  const k = Math.max(0, ks);
  return 1 + k - Math.sqrt(k * k + 2 * k);
}

/**
 * Mixes two sRGB pigment colors using Kubelka-Munk K/S absorption-to-scattering ratios
 * so subtractive mixtures (e.g. Yellow + Blue -> Olive/Sap Green) stay realistic.
 */
function mixPigmentsKM(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  const wA = 1 - t;
  const wB = t;
  const rKS = wA * reflectanceToKS(SRGB_TO_LINEAR[a[0]]) + wB * reflectanceToKS(SRGB_TO_LINEAR[b[0]]);
  const gKS = wA * reflectanceToKS(SRGB_TO_LINEAR[a[1]]) + wB * reflectanceToKS(SRGB_TO_LINEAR[b[1]]);
  const bKS = wA * reflectanceToKS(SRGB_TO_LINEAR[a[2]]) + wB * reflectanceToKS(SRGB_TO_LINEAR[b[2]]);
  return [
    linearToSrgbByte(ksToReflectance(rKS)),
    linearToSrgbByte(ksToReflectance(gKS)),
    linearToSrgbByte(ksToReflectance(bKS)),
  ];
}

const paletteAnchorCache = new Map<string, [number, number, number][]>();

function getPaletteBasePigments(
  paletteId: LimitedPaletteId,
  randomChallenge: RandomChallengePalette | null,
): { key: string; pigments: PalettePigment[] } | null {
  if (paletteId === 'none') return null;
  if (paletteId === 'random3') {
    if (!randomChallenge || randomChallenge.pigments.length === 0) return null;
    const base: PalettePigment[] = [PAPER_WHITE_PIGMENT, ...randomChallenge.pigments];
    if (randomChallenge.includeLinerBlack) {
      base.push(LINER_BLACK_PIGMENT);
    }
    const key = `random3:${base.map((p) => p.hex).join(',')}`;
    return { key, pigments: base };
  }
  const def = LIMITED_PALETTES.find((p) => p.id === paletteId);
  if (!def || def.pigments.length === 0) return null;
  return { key: def.id, pigments: def.pigments };
}

/**
 * Build realistic Kubelka-Munk pigment mixture anchors for a limited painting palette so
 * subtractive mixes (greens, oranges, purples, neutral darks) remain authentic.
 */
function buildPaletteMixAnchors(
  paletteId: LimitedPaletteId,
  randomChallenge: RandomChallengePalette | null,
): [number, number, number][] {
  const resolved = getPaletteBasePigments(paletteId, randomChallenge);
  if (!resolved) return [];

  const cached = paletteAnchorCache.get(resolved.key);
  if (cached) return cached;

  const base = resolved.pigments.map((p) => p.rgb);
  const anchors: [number, number, number][] = [...base];

  // Pairwise subtractive K/S pigment mixes
  for (let i = 0; i < base.length; i++) {
    for (let j = i + 1; j < base.length; j++) {
      const a = base[i];
      const b = base[j];
      anchors.push(mixPigmentsKM(a, b, 0.25));
      anchors.push(mixPigmentsKM(a, b, 0.5));
      anchors.push(mixPigmentsKM(a, b, 0.75));
    }
  }

  // Also add paper-white tints of secondary pairs when there's no dedicated white mix
  // (helps 3-color watercolor challenges reach bright green/violet/orange washes smoothly)
  const white = base[0];
  const isFirstLight =
    white && (0.299 * white[0] + 0.587 * white[1] + 0.114 * white[2]) > 210;
  if (isFirstLight && base.length >= 4) {
    const chromas = base.slice(1).filter((c) => {
      const max = Math.max(c[0], c[1], c[2]);
      const min = Math.min(c[0], c[1], c[2]);
      return max - min > 30;
    });
    for (let i = 0; i < chromas.length; i++) {
      for (let j = i + 1; j < chromas.length; j++) {
        const sec = mixPigmentsKM(chromas[i], chromas[j], 0.5);
        anchors.push(mixPigmentsKM(white, sec, 0.5));
      }
    }
  }

  if (paletteAnchorCache.size > 12) {
    const oldestKey = paletteAnchorCache.keys().next().value;
    if (oldestKey) paletteAnchorCache.delete(oldestKey);
  }
  paletteAnchorCache.set(resolved.key, anchors);
  return anchors;
}

/**
 * Builds a 256-entry RGB tone curve LUT for watercolor transparency:
 * 1) Black Point Lift  2) Transparency Gamma Boost  3) Highlight Paper Clipping
 */
function buildWatercolorToneLUT(
  blackLift: number,
  gamma: number,
  whiteClip: number,
): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256);
  const lift = Math.max(0, Math.min(0.4, blackLift));
  const invGamma = 1 / Math.max(0.5, gamma);
  const clip = Math.max(0.1, Math.min(1, whiteClip));

  for (let i = 0; i < 256; i++) {
    const iIn = i / 255;
    const iLift = lift + iIn * (1 - lift);
    const iGamma = Math.pow(iLift, invGamma);
    const iOut = Math.min(1, iGamma / clip);
    lut[i] = Math.round(iOut * 255);
  }
  return lut;
}

export function computeFilteredCanvas(
  sourceCanvas: HTMLCanvasElement,
  analysis: Pick<
    AnalysisSettings,
    | 'grayscale'
    | 'posterizeLevels'
    | 'thresholdBias'
    | 'blurRadius'
    | 'limitedPalette'
    | 'randomChallenge'
    | 'watercolor'
  >,
  maxEdge: number = MAX_FILTER_EDGE,
): HTMLCanvasElement {
  const {
    grayscale,
    posterizeLevels,
    thresholdBias,
    blurRadius,
    limitedPalette,
    randomChallenge,
    watercolor,
  } = analysis;
  const { toneCurve } = watercolor;

  const toneActive =
    toneCurve.enabled &&
    (toneCurve.blackLift > 0.001 ||
      Math.abs(toneCurve.gamma - 1) > 0.001 ||
      toneCurve.whiteClip < 0.999);
  const paletteActive =
    !grayscale &&
    limitedPalette !== 'none' &&
    (limitedPalette !== 'random3' || Boolean(randomChallenge));

  // Return original high-res canvas directly when no filters are active (sharpest + zero extra memory)
  if (
    !grayscale &&
    posterizeLevels === 0 &&
    blurRadius <= 0 &&
    !paletteActive &&
    !toneActive
  ) {
    return sourceCanvas;
  }

  const longest = Math.max(sourceCanvas.width, sourceCanvas.height);
  const filterRatio = longest > maxEdge ? maxEdge / longest : 1;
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

  // 1) Squint Blur (scales consistently across preview and full-res edge lengths)
  if (blurRadius > 0) {
    const scaleFactor = Math.max(w, h) / 1000;
    const scaledR = Math.max(1, Math.round(blurRadius * 1.25 * scaleFactor));
    applyBoxBlur(data, w, h, scaledR);
    if (scaledR > 2) {
      applyBoxBlur(data, w, h, Math.max(1, Math.round(scaledR * 0.7)));
    }
  }

  // 2) Watercolor Tone Curve (per RGB channel via 256-entry LUT)
  if (toneActive) {
    const lut = buildWatercolorToneLUT(
      toneCurve.blackLift,
      toneCurve.gamma,
      toneCurve.whiteClip,
    );
    for (let i = 0; i < data.length; i += 4) {
      data[i] = lut[data[i]];
      data[i + 1] = lut[data[i + 1]];
      data[i + 2] = lut[data[i + 2]];
    }
  }

  // 3) Limited Palette Simulation (Kubelka-Munk anchors + smooth top-3 weighted blend)
  if (paletteActive) {
    const anchors = buildPaletteMixAnchors(limitedPalette, randomChallenge);
    if (anchors.length > 0) {
      const aLen = anchors.length;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        let idx1 = 0;
        let idx2 = 0;
        let idx3 = 0;
        let d1 = 1e12;
        let d2 = 1e12;
        let d3 = 1e12;

        for (let k = 0; k < aLen; k++) {
          const anchor = anchors[k];
          const dr = r - anchor[0];
          const dg = g - anchor[1];
          const db = b - anchor[2];
          // Redmean-weighted perceptual distance approximation (fast, much better than flat sRGB)
          const rMean = (r + anchor[0]) * 0.5;
          const dist =
            (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db;
          if (dist < d1) {
            d3 = d2;
            idx3 = idx2;
            d2 = d1;
            idx2 = idx1;
            d1 = dist;
            idx1 = k;
          } else if (dist < d2) {
            d3 = d2;
            idx3 = idx2;
            d2 = dist;
            idx2 = k;
          } else if (dist < d3) {
            d3 = dist;
            idx3 = k;
          }
        }

        const w1 = 1 / (d1 + 240);
        const w2 = 1 / (d2 + 240);
        const w3 = 1 / (d3 + 240);
        const wSum = w1 + w2 + w3;
        const c1 = anchors[idx1];
        const c2 = anchors[idx2];
        const c3 = anchors[idx3];

        data[i] = Math.round((c1[0] * w1 + c2[0] * w2 + c3[0] * w3) / wSum);
        data[i + 1] = Math.round((c1[1] * w1 + c2[1] * w2 + c3[1] * w3) / wSum);
        data[i + 2] = Math.round((c1[2] * w1 + c2[2] * w2 + c3[2] * w3) / wSum);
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
