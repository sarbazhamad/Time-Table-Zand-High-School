import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';

interface AppIntroProps {
  schoolName?: string;
  directorate?: string;
  onComplete: () => void;
}

const INTRO_DURATION_MS = 2900;

export const AppIntro: React.FC<AppIntroProps> = ({
  schoolName,
  directorate,
  onComplete,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [iconLoaded, setIconLoaded] = useState(true);

  useEffect(() => {
    const duration = prefersReducedMotion ? 1100 : INTRO_DURATION_MS;
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, duration);
    return () => window.clearTimeout(timer);
  }, [prefersReducedMotion]);

  const handleDismiss = () => {
    setVisible(false);
  };

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {visible && (
        <motion.div
          key="app-intro-overlay"
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-label="خشتەی دابەشکردنی وانەکان"
          onClick={handleDismiss}
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            scale: prefersReducedMotion ? 1 : 1.03,
            transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
          }}
          className="no-print fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#0f235c] via-[#1e3a8a] to-[#10245e] px-6 text-white select-none"
        >
          {/* Ambient radial golden-navy focal glow behind the center icon */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{
              opacity: 1,
              scale: prefersReducedMotion ? 1 : [0.95, 1.05, 1],
            }}
            transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute h-[420px] w-[420px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(245,158,11,0.22) 0%, rgba(59,130,246,0.16) 42%, rgba(15,35,92,0) 72%)',
            }}
          />

          {/* Subtle architectural geometric rings centered behind the icon */}
          {!prefersReducedMotion && (
            <>
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.55 }}
                animate={{ opacity: [0, 0.35, 0.16], scale: [0.55, 1.08, 1.18] }}
                transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute h-64 w-64 rounded-full border border-amber-300/35 sm:h-72 sm:w-72"
              />
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: [0, 0.22, 0.1], scale: [0.6, 1.32, 1.48] }}
                transition={{ duration: 2.2, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute h-64 w-64 rounded-full border border-blue-200/25 sm:h-72 sm:w-72"
              />
            </>
          )}

          {/* Centerpiece Content Stack: Icon in the Middle + Text Directly Under */}
          <div className="relative z-10 flex flex-col items-center text-center">
            {/* Animated App Icon Container */}
            <motion.div
              initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.72, y: prefersReducedMotion ? 0 : 20 }}
              animate={{
                opacity: 1,
                scale: 1,
                y: prefersReducedMotion ? 0 : [0, -5, 0],
              }}
              transition={{
                opacity: { duration: 0.65, ease: [0.16, 1, 0.3, 1] },
                scale: { duration: 0.8, ease: [0.16, 1, 0.3, 1] },
                y: prefersReducedMotion
                  ? { duration: 0.4 }
                  : {
                      duration: 2.6,
                      repeat: Infinity,
                      repeatType: 'mirror',
                      ease: 'easeInOut',
                      delay: 0.7,
                    },
              }}
              className="relative"
            >
              {/* Soft outer halo frame */}
              <div className="relative h-36 w-36 overflow-hidden rounded-[30px] shadow-[0_24px_60px_-12px_rgba(3,12,38,0.75)] ring-1 ring-white/25 sm:h-44 sm:w-44 sm:rounded-[36px]">
                {iconLoaded ? (
                  <img
                    src="/pwa-512x512.png"
                    alt="خشتەی دابەشکردنی وانەکان"
                    referrerPolicy="no-referrer"
                    onError={() => setIconLoaded(false)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#1e3a8a] text-2xl font-extrabold text-amber-300">
                    خشتەساز
                  </div>
                )}

                {/* Animated Diagonal Light Sheen Sweep */}
                {!prefersReducedMotion && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ x: '140%', opacity: 0 }}
                    animate={{ x: '-160%', opacity: [0, 0.55, 0] }}
                    transition={{
                      duration: 1.05,
                      delay: 0.65,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-20 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                  />
                )}
              </div>
            </motion.div>

            {/* Primary Kurdish Title Directly Under the Icon */}
            <motion.h1
              initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="mt-7 text-2xl font-extrabold tracking-tight text-white text-balance drop-shadow-xs sm:text-4xl"
            >
              خشتەی دابەشکردنی وانەکان
            </motion.h1>

            {/* Expanding Golden Accent Divider */}
            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.65, delay: 0.58, ease: [0.16, 1, 0.3, 1] }}
              className="mt-4 h-0.5 w-32 origin-center rounded-full bg-gradient-to-l from-transparent via-[#f59e0b] to-transparent sm:w-40"
            />

            {/* School Branding Subtitle (Unboxed Clean Metadata) */}
            {(schoolName || directorate) && (
              <motion.p
                initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.72, ease: [0.16, 1, 0.3, 1] }}
                className="mt-3.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs font-medium text-blue-100/90 sm:text-sm"
              >
                {schoolName && <span className="font-semibold text-white">{schoolName}</span>}
                {schoolName && directorate && (
                  <span aria-hidden="true" className="text-amber-300/80">
                    ·
                  </span>
                )}
                {directorate && <span>{directorate}</span>}
              </motion.p>
            )}

            {/* Slim Progress Track */}
            <div className="mt-8 h-1 w-44 overflow-hidden rounded-full bg-white/15 sm:w-52">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  duration: (prefersReducedMotion ? 1000 : INTRO_DURATION_MS - 150) / 1000,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="h-full w-full origin-right rounded-full bg-gradient-to-l from-[#f59e0b] via-[#fbbf24] to-white"
              />
            </div>

            {/* Subtle Instant Enter Action */}
            <motion.button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleDismiss();
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.9 }}
              className="mt-5 inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-blue-100/90 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              <span>چوونەژوورەوە</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </motion.button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
