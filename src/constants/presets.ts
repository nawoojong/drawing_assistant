import {
  LimitedPaletteDefinition,
  PalettePigment,
  PaperPreset,
  RandomChallengePalette,
  SampleReference,
  WatercolorTonePresetId,
} from '../types';
import sampleUrbanSketch from '../assets/images/sample_urban_sketch_1796733465747.jpg';
import sampleStillLife from '../assets/images/sample_still_life_1796733467412.jpg';
import sampleMountainLake from '../assets/images/sample_mountain_lake_1796733465895.jpg';

export const PAPER_PRESETS: PaperPreset[] = [
  // Standard Ratios (default mm reference scale for square grid calculation)
  { id: 'ratio-4-3', name: '4:3 표준', group: 'ratio', widthMm: 240, heightMm: 180, subtitle: '4:3' },
  { id: 'ratio-3-2', name: '3:2 사진', group: 'ratio', widthMm: 240, heightMm: 160, subtitle: '3:2' },
  { id: 'ratio-16-9', name: '16:9 와이드', group: 'ratio', widthMm: 320, heightMm: 180, subtitle: '16:9' },
  { id: 'ratio-1-1', name: '1:1 정방형', group: 'ratio', widthMm: 200, heightMm: 200, subtitle: '1:1' },

  // Paper Sizes
  { id: 'paper-a4', name: 'A4 용지', group: 'paper', widthMm: 210, heightMm: 297, subtitle: '210×297mm' },
  { id: 'paper-b5', name: 'B5 용지', group: 'paper', widthMm: 182, heightMm: 257, subtitle: '182×257mm' },

  // F-Size Canvases (Landscape standard)
  { id: 'f-4', name: 'F4호 캔버스', group: 'f-size', widthMm: 334, heightMm: 242, subtitle: '334×242mm' },
  { id: 'f-6', name: 'F6호 캔버스', group: 'f-size', widthMm: 410, heightMm: 318, subtitle: '410×318mm' },
  { id: 'f-8', name: 'F8호 캔버스', group: 'f-size', widthMm: 455, heightMm: 379, subtitle: '455×379mm' },
  { id: 'f-10', name: 'F10호 캔버스', group: 'f-size', widthMm: 530, heightMm: 455, subtitle: '530×455mm' },
];

export const SAMPLE_REFERENCES: SampleReference[] = [
  {
    id: 'urban-sketch',
    title: '석조 골목길 풍경',
    category: '어반 스케치',
    src: sampleUrbanSketch,
    aspectHint: '4:3',
  },
  {
    id: 'still-life',
    title: '도자기 주전자와 레몬 정물',
    category: '정물 명암',
    src: sampleStillLife,
    aspectHint: '3:4',
  },
  {
    id: 'mountain-lake',
    title: '알프스 능선과 호수',
    category: '풍경 원근',
    src: sampleMountainLake,
    aspectHint: '16:9',
  },
];

export const LIMITED_PALETTES: LimitedPaletteDefinition[] = [
  {
    id: 'none',
    name: '원본 색상',
    subtitle: '제한 없음',
    pigments: [],
  },
  {
    id: 'zorn',
    name: '존 팔레트 (Zorn)',
    subtitle: '인물·고전 4색',
    pigments: [
      { name: '티타늄 화이트', hex: '#F3F1EC', rgb: [243, 241, 236] },
      { name: '옐로우 오커', hex: '#C98E32', rgb: [201, 142, 50] },
      { name: '버밀리언 레드', hex: '#C63D2F', rgb: [198, 61, 47] },
      { name: '아이보리 블랙', hex: '#1E1F22', rgb: [30, 31, 34] },
    ],
  },
  {
    id: 'primary',
    name: '3원색 + 화이트·엄버',
    subtitle: '기본 조색 5색',
    pigments: [
      { name: '티타늄 화이트', hex: '#F4F3EE', rgb: [244, 243, 238] },
      { name: '카드뮴 옐로우', hex: '#E6B822', rgb: [230, 184, 34] },
      { name: '카드뮴 레드', hex: '#C83228', rgb: [200, 50, 40] },
      { name: '울트라마린 블루', hex: '#26438C', rgb: [38, 67, 140] },
      { name: '번트 엄버', hex: '#4B2E1E', rgb: [75, 46, 30] },
    ],
  },
  {
    id: 'urban',
    name: '어반 스케치 수채',
    subtitle: '풍경 야외 5색',
    pigments: [
      { name: '화이트 페이퍼', hex: '#F5F3EC', rgb: [245, 243, 236] },
      { name: '로우 시에나', hex: '#C9923B', rgb: [201, 146, 59] },
      { name: '번트 시에나', hex: '#9C492B', rgb: [156, 73, 43] },
      { name: '프렌치 울트라마린', hex: '#2B4C7E', rgb: [43, 76, 126] },
      { name: '페인즈 그레이', hex: '#2D3640', rgb: [45, 54, 64] },
    ],
  },
  {
    id: 'sepia',
    name: '세피아 모노크롬',
    subtitle: '단색 명암 톤',
    pigments: [
      { name: '크림 페이퍼', hex: '#F2E9D8', rgb: [242, 233, 216] },
      { name: '웜 오커', hex: '#B88B58', rgb: [184, 139, 88] },
      { name: '번트 엄버', hex: '#5C3B24', rgb: [92, 59, 36] },
      { name: '딥 월넛', hex: '#231710', rgb: [35, 23, 16] },
    ],
  },
];

export const GRID_COLOR_MAP: Record<string, { label: string; stroke: string; swatch: string }> = {
  'dual-white': { label: '화이트', stroke: '#FFFFFF', swatch: '#FFFFFF' },
  cyan: { label: '시안', stroke: '#38BDF8', swatch: '#38BDF8' },
  crimson: { label: '크림슨', stroke: '#F43F5E', swatch: '#F43F5E' },
  amber: { label: '앰버', stroke: '#FBBF24', swatch: '#FBBF24' },
  graphite: { label: '차콜', stroke: '#18181B', swatch: '#27272A' },
};

export interface WatercolorTonePresetDef {
  id: WatercolorTonePresetId;
  label: string;
  blackLift: number;
  gamma: number;
  whiteClip: number;
}

export const WATERCOLOR_TONE_PRESETS: WatercolorTonePresetDef[] = [
  { id: 'none', label: '끔', blackLift: 0, gamma: 1, whiteClip: 1 },
  { id: 'wash', label: '가벼운 워시', blackLift: 0.06, gamma: 1.15, whiteClip: 0.96 },
  { id: 'clear', label: '맑은 수채', blackLift: 0.1, gamma: 1.25, whiteClip: 0.93 },
  { id: 'paper', label: '여백 강조', blackLift: 0.14, gamma: 1.35, whiteClip: 0.89 },
];

export const SQUINT_PRESETS: { label: string; pct: number; blurRadius: number }[] = [
  { label: '원본', pct: 0, blurRadius: 0 },
  { label: '잔디테일', pct: 30, blurRadius: 7 },
  { label: '큰 덩어리', pct: 60, blurRadius: 14 },
  { label: '강한 실눈', pct: 100, blurRadius: 24 },
];

export const PAPER_WHITE_PIGMENT: PalettePigment = {
  name: '화이트 페이퍼',
  hex: '#F5F3EC',
  rgb: [245, 243, 236],
};

export const LINER_BLACK_PIGMENT: PalettePigment = {
  name: '피그먼트 라이너 블랙',
  hex: '#1C1D20',
  rgb: [28, 29, 32],
};

const WARM_PIGMENTS: PalettePigment[] = [
  { name: '버밀리언 레드', hex: '#C63D2F', rgb: [198, 61, 47] },
  { name: '알리자린 크림슨', hex: '#9D2235', rgb: [157, 34, 53] },
  { name: '번트 시에나', hex: '#9C492B', rgb: [156, 73, 43] },
  { name: '카드뮴 오렌지', hex: '#D96428', rgb: [217, 100, 40] },
  { name: '로즈 매더', hex: '#B84569', rgb: [184, 69, 105] },
  { name: '베네치안 레드', hex: '#8F362C', rgb: [143, 54, 44] },
];

const YELLOW_PIGMENTS: PalettePigment[] = [
  { name: '옐로우 오커', hex: '#C98E32', rgb: [201, 142, 50] },
  { name: '로우 시에나', hex: '#C9923B', rgb: [201, 146, 59] },
  { name: '카드뮴 옐로우', hex: '#E6B822', rgb: [230, 184, 34] },
  { name: '네이플스 옐로우', hex: '#E4C373', rgb: [228, 195, 115] },
  { name: '퀸아크리돈 골드', hex: '#C57F1F', rgb: [197, 127, 31] },
  { name: '한자 옐로우', hex: '#E9CE3B', rgb: [233, 206, 59] },
];

const COOL_PIGMENTS: PalettePigment[] = [
  { name: '울트라마린 블루', hex: '#26438C', rgb: [38, 67, 140] },
  { name: '프러시안 블루', hex: '#1B3A5C', rgb: [27, 58, 92] },
  { name: '세룰리안 블루', hex: '#3B82A6', rgb: [59, 130, 166] },
  { name: '비리디언 그린', hex: '#226E5F', rgb: [34, 110, 95] },
  { name: '페인즈 그레이', hex: '#2F3B48', rgb: [47, 59, 72] },
  { name: '인디고', hex: '#222F4A', rgb: [34, 47, 74] },
  { name: '코발트 바이올렛', hex: '#634A8A', rgb: [99, 74, 138] },
  { name: '터쿼이즈 블루', hex: '#237A86', rgb: [35, 122, 134] },
];

const CHALLENGE_LABELS = [
  '3색 워시 챌린지',
  '어반 트라이어드',
  '고전 조색 미션',
  '라이트 스케치 조합',
  '색온도 대비 챌린지',
];

function pickDifferent(pool: PalettePigment[], avoidHex?: string): PalettePigment {
  const filtered = avoidHex ? pool.filter((p) => p.hex !== avoidHex) : pool;
  const source = filtered.length > 0 ? filtered : pool;
  return source[Math.floor(Math.random() * source.length)];
}

export function drawRandomThreeColorChallenge(
  includeLinerBlack: boolean,
  previous?: RandomChallengePalette | null,
): RandomChallengePalette {
  const warm = pickDifferent(WARM_PIGMENTS, previous?.pigments[0]?.hex);
  const yellow = pickDifferent(YELLOW_PIGMENTS, previous?.pigments[1]?.hex);
  const cool = pickDifferent(COOL_PIGMENTS, previous?.pigments[2]?.hex);
  const label = CHALLENGE_LABELS[Math.floor(Math.random() * CHALLENGE_LABELS.length)];
  return {
    label,
    pigments: [warm, yellow, cool],
    includeLinerBlack,
  };
}

export const MM_PER_INCH = 25.4;
