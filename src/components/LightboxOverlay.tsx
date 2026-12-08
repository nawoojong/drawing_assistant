import React, { useEffect, useRef, useState } from 'react';
import { Lock } from 'lucide-react';

interface LightboxOverlayProps {
  active: boolean;
  onUnlock: () => void;
}

const HOLD_DURATION_MS = 1200;

export const LightboxOverlay: React.FC<LightboxOverlayProps> = ({ active, onUnlock }) => {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  useEffect(() => {
    if (!active) {
      setHolding(false);
      setProgress(0);
    }
  }, [active]);

  useEffect(() => {
    if (!holding) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setProgress(0);
      return;
    }

    startRef.current = performance.now();
    const tick = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / HOLD_DURATION_MS);
      setProgress(pct);
      if (pct >= 1) {
        setHolding(false);
        setProgress(0);
        onUnlock();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [holding, onUnlock]);

  if (!active) return null;

  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div
      className="fixed inset-0 z-50 touch-none select-none"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Full screen transparent shield absorbs accidental palm/paper touches */}
      <div className="absolute inset-0 bg-transparent" />

      {/* Fixed-coordinate corner Long-Press Unlock button */}
      <div className="absolute bottom-6 right-6 pt-safe pb-safe">
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            setHolding(true);
          }}
          onPointerUp={() => setHolding(false)}
          onPointerLeave={() => setHolding(false)}
          onPointerCancel={() => setHolding(false)}
          className="relative min-h-[48px] px-4 py-2.5 rounded-full bg-zinc-950/85 text-zinc-50 border border-white/20 shadow-xl backdrop-blur-md flex items-center gap-2.5 text-xs font-medium cursor-pointer select-none"
        >
          <span className="relative w-9 h-9 flex items-center justify-center shrink-0">
            <svg className="w-9 h-9 -rotate-90" viewBox="0 0 40 40">
              <circle
                cx="20"
                cy="20"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="2.5"
              />
              <circle
                cx="20"
                cy="20"
                r={radius}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
              />
            </svg>
            <Lock className="w-3.5 h-3.5 absolute" />
          </span>
          <span className="whitespace-nowrap">
            {holding ? '계속 누르고 계세요...' : '길게 눌러 잠금 해제'}
          </span>
        </button>
      </div>
    </div>
  );
};
