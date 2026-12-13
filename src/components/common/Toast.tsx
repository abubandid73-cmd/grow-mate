import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const Toast: React.FC = () => {
  const { toastMessage, canUndo, triggerUndo, language, activeModal } = useApp();

  const undoLabel =
    language === 'ru' ? 'Отменить' : language === 'en' ? 'Undo' : 'Bekor qilish';

  // An open window has its buttons at the bottom, so the message goes to the top. The goal post
  // window has buttons at both ends: there it sits just above the bottom bar.
  const inPost = activeModal === 'goal-post-detail';
  const atTop = Boolean(activeModal) && !inPost;
  const away = { opacity: 0, y: atTop ? -24 : 24, scale: 0.92 };

  return (
    <AnimatePresence>
      {toastMessage && (
        <div
          className={`fixed inset-x-0 z-[70] flex justify-center px-4 pointer-events-none ${
            atTop ? 'top-[max(16px,env(safe-area-inset-top))]' : inPost ? 'bottom-[calc(88px+max(20px,env(safe-area-inset-bottom)))]' : 'bottom-24'
          }`}
        >
          <motion.div
            initial={away}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={away}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="bg-invert text-invert-ink px-4 py-2.5 rounded-full shadow-[0_12px_36px_rgba(0,0,0,0.45)] flex items-center gap-2.5 text-[14px] font-semibold max-w-full pointer-events-auto"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className="truncate min-w-0">{toastMessage}</span>
            {canUndo && (
              <button
                type="button"
                onClick={triggerUndo}
                className="ml-1 px-2.5 py-1 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#04281b] text-[13px] font-extrabold flex items-center gap-1 shrink-0 transition-colors"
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
