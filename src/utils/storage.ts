import { PersistedPreferences } from '../types';

const PREFS_KEY = 'atelier_grid_prefs_v1';
const DB_NAME = 'atelier_grid_storage';
const STORE_NAME = 'images';
const IMAGE_KEY = 'active_custom_image';

export const DEFAULT_PREFERENCES: PersistedPreferences = {
  theme: 'dark',
  paper: {
    presetId: 'ratio-4-3',
    unit: 'mm',
    widthMm: 240,
    heightMm: 180,
    isLandscape: true,
  },
  grid: {
    type: 'square',
    squareCols: 6,
    dividedCols: 3,
    dividedRows: 3,
    marginMm: 0,
    showDiagonals: false,
    showGoldenRatio: false,
    showCoordinates: true,
    dualContrast: true,
    colorPreset: 'dual-white',
    lineWidth: 1,
    opacity: 0.78,
  },
  analysis: {
    grayscale: false,
    posterizeLevels: 0,
    thresholdBias: 0,
    blurRadius: 0,
    sampleSize: 3,
    limitedPalette: 'none',
    randomChallenge: null,
    watercolor: {
      toneCurve: {
        enabled: false,
        presetId: 'clear',
        blackLift: 0.1,
        gamma: 1.25,
        whiteClip: 0.93,
      },
    },
  },
  flip: {
    horizontal: false,
    vertical: false,
  },
  cropTransform: {
    offsetX: 0,
    offsetY: 0,
    scale: 1,
  },
  viewTransform: {
    panX: 0,
    panY: 0,
    zoom: 1,
  },
  activeSampleId: 'urban-sketch',
  savedSwatches: [],
};

export function loadPreferences(): PersistedPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<PersistedPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      paper: { ...DEFAULT_PREFERENCES.paper, ...(parsed.paper ?? {}) },
      grid: { ...DEFAULT_PREFERENCES.grid, ...(parsed.grid ?? {}) },
      analysis: {
        ...DEFAULT_PREFERENCES.analysis,
        ...(parsed.analysis ?? {}),
        randomChallenge: parsed.analysis?.randomChallenge ?? null,
        watercolor: {
          toneCurve: {
            ...DEFAULT_PREFERENCES.analysis.watercolor.toneCurve,
            ...(parsed.analysis?.watercolor?.toneCurve ?? {}),
          },
        },
      },
      flip: { ...DEFAULT_PREFERENCES.flip, ...(parsed.flip ?? {}) },
      cropTransform: { ...DEFAULT_PREFERENCES.cropTransform, ...(parsed.cropTransform ?? {}) },
      viewTransform: { ...DEFAULT_PREFERENCES.viewTransform, ...(parsed.viewTransform ?? {}) },
      savedSwatches: Array.isArray(parsed.savedSwatches) ? parsed.savedSwatches : [],
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: PersistedPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveCustomImageDataUrl(dataUrl: string | null): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      if (dataUrl === null) {
        store.delete(IMAGE_KEY);
      } else {
        store.put(dataUrl, IMAGE_KEY);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // IndexedDB unavailable in private browsing; ignore gracefully
  }
}

export async function loadCustomImageDataUrl(): Promise<string | null> {
  try {
    const db = await openDB();
    const result = await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(IMAGE_KEY);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}
