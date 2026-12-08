import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, HelpCircle, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [swActive, setSwActive] = useState<boolean>(false);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => setSwActive(Boolean(reg?.active || reg?.installing || reg?.waiting)))
        .catch(() => setSwActive(false));
    }
  }, [showGuide]);

  if (isInstalled) {
    return (
      <div className="w-full min-h-[42px] px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#141416] text-xs text-zinc-600 dark:text-zinc-300 flex items-center justify-center gap-2">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>설치된 앱으로 실행 중 (오프라인 지원)</span>
      </div>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="w-full min-h-[44px] px-4 rounded-xl bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950 text-xs font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>앱 설치하기 (오프라인 PWA)</span>
      </button>
    );
  }

  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="w-full min-h-[44px] px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#141416] text-xs font-medium flex items-center justify-center gap-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
      >
        {isIOS ? <Share className="w-4 h-4 shrink-0" /> : <HelpCircle className="w-4 h-4 shrink-0" />}
        <span>{isIOS ? 'iOS 홈 화면에 앱 설치 안내' : '홈 화면에 앱 설치 방법 (PWA)'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1C1C20] border border-zinc-200 dark:border-zinc-800 p-5 shadow-2xl space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">홈 화면에 앱 설치 (PWA)</h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                aria-label="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isInIframe && (
              <p className="text-xs text-amber-600 dark:text-amber-400 leading-relaxed">
                현재 미리보기 프레임(iframe) 안에서 실행 중이라 브라우저 설치 버튼이 차단됩니다. GitHub Pages 주소를 Safari 또는 Chrome에서 직접 열어 주세요.
              </p>
            )}

            {isIOS ? (
              <ol className="text-xs text-zinc-600 dark:text-zinc-300 space-y-2 leading-relaxed">
                <li>1. 반드시 <strong>Safari 브라우저</strong>에서 앱 URL을 직접 여세요.</li>
                <li>2. 하단 또는 상단의 <strong>공유(Share)</strong> 버튼을 누른 뒤 <strong>홈 화면에 추가</strong>를 선택하세요.</li>
              </ol>
            ) : (
              <ol className="text-xs text-zinc-600 dark:text-zinc-300 space-y-2 leading-relaxed">
                <li>1. <strong>Chrome / Edge / 삼성 인터넷</strong> 주소창에서 직접 열어주세요.</li>
                <li>2. 주소창 우측 설치 아이콘 또는 브라우저 메뉴(<strong>⋮</strong>) → <strong>홈 화면에 추가 / 앱 설치</strong>를 선택하면 오프라인 앱으로 설치됩니다.</li>
              </ol>
            )}

            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono-tabular">
              오프라인 캐시 상태: {swActive ? '활성 (준비됨)' : '대기 또는 미지원 환경'}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[42px] rounded-xl bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950 text-xs font-medium cursor-pointer"
            >
              확인
            </button>
          </div>
        </div>
      )}
    </>
  );
};
