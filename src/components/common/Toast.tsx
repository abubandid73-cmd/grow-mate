import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const Toast: React.FC = () => {
  const { toastMessage, canUndo, triggerUndo, language } = useApp();

  const undoLabel =
    language === 'ru' ? 'Отменить' : language === 'en' ? 'Undo' : 'Bekor qilish';

  return (
    <AnimatePresence>
      {toastMessage && (
        <div className="fixed bottom-24 inset-x-0 z-[70] flex justify-center px-4 pointer-events-none">
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.92 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="bg-[#111315]/95 backdrop-blur-2xl text-white px-4 py-2.5 rounded-full shadow-[0_12px_36px_rgba(0,0,0,0.45)] ring-1 ring-white/20 flex items-center gap-2.5 text-xs font-semibold max-w-full pointer-events-auto"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className="truncate min-w-0">{toastMessage}</span>
            {canUndo && (
              <button
                type="button"
                onClick={triggerUndo}
                className="ml-1 px-2.5 py-1 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#111315] text-[11px] font-extrabold flex items-center gap-1 shrink-0 transition-colors"
              >
                <RotateCcw size={11} className="stroke-[2.6]" />
                <span>{undoLabel}</span>
              </button>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
