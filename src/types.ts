export type Unit = 'mm' | 'inch';

export type PresetGroup = 'ratio' | 'paper' | 'f-size' | 'custom';

export interface PaperPreset {
  id: string;
  name: string;
  group: PresetGroup;
  widthMm: number;
  heightMm: number;
  subtitle: string;
}

export type WorkspaceMode = 'crop' | 'sketch';

export type GridType = 'square' | 'divided' | 'none';

export type GridColorPreset = 'dual-white' | 'cyan' | 'crimson' | 'amber' | 'graphite';

export type PosterizeLevel = 0 | 2 | 3 | 5 | 7;

export type SampleRadius = 1 | 3 | 5;

export type LimitedPaletteId = 'none' | 'zorn' | 'primary' | 'urban' | 'sepia' | 'random3';

export interface PalettePigment {
  name: string;
  hex: string;
  rgb: [number, number, number];
}

export interface RandomChallengePalette {
  label: string;
  pigments: PalettePigment[];
  includeLinerBlack: boolean;
}

export type WatercolorTonePresetId = 'none' | 'wash' | 'clear' | 'paper';

export interface WatercolorToneSettings {
  enabled: boolean;
  presetId: WatercolorTonePresetId;
  blackLift: number; // 0..0.25
  gamma: number; // 1..1.6
  whiteClip: number; // 0.8..1
}

export interface WatercolorSettings {
  toneCurve: WatercolorToneSettings;
}

export type ToolTab = 'crop' | 'grid' | 'value' | 'lightbox';

export interface PaperSettings {
  presetId: string;
  unit: Unit;
  widthMm: number;
  heightMm: number;
  isLandscape: boolean;
}

export interface GridSettings {
  type: GridType;
  squareCols: number; // Nx for square grid (2..24)
  dividedCols: number; // N for divided grid
  dividedRows: number; // M for divided grid
  marginMm: number; // Uniform outer margin around grid in mm (0 = no border)
  showDiagonals: boolean;
  showGoldenRatio: boolean;
  showCoordinates: boolean;
  dualContrast: boolean;
  colorPreset: GridColorPreset;
  lineWidth: number; // 0.5..3
  opacity: number; // 0.1..1
}

export interface AnalysisSettings {
  grayscale: boolean;
  posterizeLevels: PosterizeLevel;
  thresholdBias: number; // -40..40
  blurRadius: number; // 0..24
  eyedropperActive: boolean;
  sampleSize: SampleRadius;
  limitedPalette: LimitedPaletteId;
  randomChallenge: RandomChallengePalette | null;
  watercolor: WatercolorSettings;
}

export interface CropTransform {
  offsetX: number; // normalized fraction of crop width (-1..1)
  offsetY: number; // normalized fraction of crop height (-1..1)
  scale: number; // multiplier >= 0.25 relative to cover fit
}

export interface ViewTransform {
  panX: number; // CSS px relative to viewport center
  panY: number; // CSS px relative to viewport center
  zoom: number; // 0.4..6
}

export interface FlipState {
  horizontal: boolean;
  vertical: boolean;
}

export interface PickedColor {
  hex: string;
  r: number;
  g: number;
  b: number;
  h: number;
  s: number;
  v: number;
  compHex: string;
  compRgb: [number, number, number];
  valueStep: number;
}

export interface SampleReference {
  id: string;
  title: string;
  category: string;
  src: string;
  aspectHint: string;
}

export interface LimitedPaletteDefinition {
  id: LimitedPaletteId;
  name: string;
  subtitle: string;
  pigments: PalettePigment[];
}

export interface PersistedPreferences {
  theme: 'dark' | 'light';
  paper: PaperSettings;
  grid: GridSettings;
  analysis: Omit<AnalysisSettings, 'eyedropperActive'>;
  flip: FlipState;
  cropTransform: CropTransform;
  viewTransform: ViewTransform;
  activeSampleId: string | null;
  savedSwatches: PickedColor[];
}
