import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-18 left-3 lg:bottom-4 lg:left-4 z-40 flex items-center gap-2 rounded-lg bg-zinc-900/95 dark:bg-zinc-100/95 text-zinc-50 dark:text-zinc-950 border border-zinc-700 dark:border-zinc-300 px-3 py-1.5 text-xs font-medium shadow-lg backdrop-blur-md"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>오프라인 모드 — 캐시된 데이터로 동작 중</span>
    </div>
  );
};
