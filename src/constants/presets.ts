import { PaperPreset, SampleReference } from '../types';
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

export const GRID_COLOR_MAP: Record<string, { label: string; stroke: string; swatch: string }> = {
  'dual-white': { label: '화이트', stroke: '#FFFFFF', swatch: '#FFFFFF' },
  cyan: { label: '시안', stroke: '#38BDF8', swatch: '#38BDF8' },
  crimson: { label: '크림슨', stroke: '#F43F5E', swatch: '#F43F5E' },
  amber: { label: '앰버', stroke: '#FBBF24', swatch: '#FBBF24' },
  graphite: { label: '차콜', stroke: '#18181B', swatch: '#27272A' },
};

export const MM_PER_INCH = 25.4;
