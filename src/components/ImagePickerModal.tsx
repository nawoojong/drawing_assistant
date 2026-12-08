import React, { useRef } from 'react';
import { Camera, Image, X } from 'lucide-react';
import { SAMPLE_REFERENCES } from '../constants/presets';
import { SampleReference } from '../types';

interface ImagePickerModalProps {
  isOpen: boolean;
  activeSampleId: string | null;
  onClose: () => void;
  onSelectFile: (file: File) => void;
  onSelectSample: (sample: SampleReference) => void;
}

export const ImagePickerModal: React.FC<ImagePickerModalProps> = ({
  isOpen,
  activeSampleId,
  onClose,
  onSelectFile,
  onSelectSample,
}) => {
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSelectFile(file);
      onClose();
    }
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl bg-white dark:bg-[#1C1C20] border border-zinc-200 dark:border-zinc-800 shadow-2xl p-5 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">레퍼런스 이미지 불러오기</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              최대 2048px로 자동 최적화되어 부드럽게 동작합니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hidden file inputs */}
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Upload Actions */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            className="min-h-[54px] px-4 py-3 rounded-xl bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950 font-medium text-xs sm:text-sm flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Image className="w-4 h-4 shrink-0" />
            <span>갤러리에서 선택</span>
          </button>
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            className="min-h-[54px] px-4 py-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#141416] font-medium text-xs sm:text-sm flex items-center justify-center gap-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Camera className="w-4 h-4 shrink-0" />
            <span>카메라 직접 촬영</span>
          </button>
        </div>

        {/* Studio Sample References */}
        <div className="space-y-2.5">
          <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            연습용 스튜디오 샘플 이미지
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {SAMPLE_REFERENCES.map((sample) => {
              const isSelected = activeSampleId === sample.id;
              return (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => {
                    onSelectSample(sample);
                    onClose();
                  }}
                  className={`group text-left rounded-xl overflow-hidden border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-zinc-900 dark:border-zinc-100 ring-1 ring-zinc-900 dark:ring-zinc-100'
                      : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600'
                  }`}
                >
                  <div className="aspect-[4/3] w-full bg-zinc-200 dark:bg-zinc-900 overflow-hidden">
                    <img
                      src={sample.src}
                      alt={sample.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  </div>
                  <div className="p-2 bg-zinc-50 dark:bg-[#141416]">
                    <div className="text-[11px] font-medium truncate">{sample.title}</div>
                    <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono-tabular">
                      {sample.category} · {sample.aspectHint}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
