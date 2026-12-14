import { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';

interface CameraStageProps {
  sceneKey: string;
  children: ReactNode;
}

/**
 * Simulates smooth camera pan + focal depth zoom transitions when switching views/tabs.
 */
export function CameraStage({ sceneKey, children }: CameraStageProps) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={sceneKey}
        initial={{ opacity: 0, scale: 0.985, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 1.008, y: -8 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="w-full"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

interface BentoTileProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  'data-testid'?: string;
}

export function BentoTile({
  children,
  className = '',
  delay = 0,
  'data-testid': testId,
}: BentoTileProps) {
  return (
    <motion.div
      data-testid={testId}
      initial={{ opacity: 0, y: 12, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.28, delay, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -2, transition: { duration: 0.18 } }}
      className={`bg-[#FFFDF9]/92 backdrop-blur-xl border border-[#264653]/12 rounded-2xl shadow-[0_12px_32px_-14px_rgba(38,70,83,0.16)] ${className}`}
    >
      {children}
    </motion.div>
  );
}
