import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { goalCategories } from '../../services/initialData';
import { CategoryIcon } from './CategoryIcon';
import { REGION_NAMES, regionLabel } from '../../services/regions';

/** Parts shared by the two "new" forms: a goal post and a club. */

/** One question of the form on its own card. `soft` is for sheets, whose own colour is the card colour. */
export const FormCard: React.FC<{ label?: React.ReactNode; aside?: React.ReactNode; soft?: boolean; children: React.ReactNode }> = ({
  label,
  aside,
  soft,
  children,
}) => (
  <section className={`rounded-[24px] p-4 ${soft ? 'bg-surface-2' : 'bg-surface border border-line'}`}>
    {(label || aside) && (
      <div className="mb-3 px-1 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-bold text-muted">{label}</h2>
        {aside}
      </div>
    )}
    {children}
  </section>
);

/** The icon of the chosen direction: it changes with a small hop, so the card already looks like the result. */
export const FormIcon: React.FC<{ categoryId: string }> = ({ categoryId }) => (
  <span className="relative w-16 h-16 shrink-0 rounded-[20px] overflow-hidden" aria-hidden>
    <AnimatePresence initial={false}>
      <motion.span
        key={categoryId}
        className="absolute inset-0"
        initial={{ y: 64 }}
        animate={{ y: 0 }}
        exit={{ y: -64 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      >
        <CategoryIcon id={categoryId} size={64} />
      </motion.span>
    </AnimatePresence>
  </span>
);

export const bigInputClass =
  'w-full min-w-0 bg-transparent text-[22px] leading-tight font-extrabold tracking-tight text-ink placeholder:text-dim focus:outline-none';

/** Direction as picture tiles. "other" is chosen when the person wants to type their own. */
export const CategoryTiles: React.FC<{ value: string; onChange: (id: string) => void; soft?: boolean }> = ({ value, onChange, soft }) => {
  const { t, language, customCategories } = useApp();
  const tiles = [
    ...goalCategories.map((c) => ({ id: c.id, label: c.label[language] || c.label.uz, icon: <CategoryIcon id={c.id} size={38} /> })),
    ...customCategories.map((c) => ({ id: c, label: c, icon: <CategoryIcon id={c} size={38} /> })),
    { id: 'other', label: t('Boshqa', 'Другое', 'Other'), icon: <span className="w-[38px] h-[38px] rounded-[12px] border-2 border-dashed border-line-strong flex items-center justify-center"><Plus size={20} /></span> },
  ];
  return (
    <div className="grid grid-cols-3 gap-2">
      {tiles.map((c) => (
        <button
          key={c.id}
          type="button"
          aria-pressed={value === c.id}
          onClick={() => onChange(c.id)}
          className={`h-[92px] min-w-0 px-0.5 rounded-[18px] border flex flex-col items-center justify-center gap-2 active:scale-[0.97] transition ${
            value === c.id ? 'bg-accent-soft border-accent text-ink' : `${soft ? 'bg-surface-3' : 'bg-surface-2'} border-transparent text-muted`
          }`}
        >
          {c.icon}
          <span className="max-w-full line-clamp-2 break-words text-[13px] leading-tight tracking-tight font-bold">{c.label}</span>
        </button>
      ))}
    </div>
  );
};

export const RegionSelect: React.FC<{ id?: string; value: string; onChange: (v: string) => void }> = ({ id, value, onChange }) => {
  const { t, language, customLocations } = useApp();
  return (
    <select
      id={id}
      aria-label={t('Hudud', 'Регион', 'Location')}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full gm-input"
    >
      {REGION_NAMES.map((r) => (
        <option key={r} value={r}>
          {regionLabel(r, language)}
        </option>
      ))}
      {customLocations.map((l) => (
        <option key={l} value={l}>
          {l}
        </option>
      ))}
      <option value="other">{t('Boshqa hudud…', 'Другой регион…', 'Other location…')}</option>
    </select>
  );
};

/** A number with − and + that can also be typed. */
export const Stepper: React.FC<{ value: string; onChange: (v: string) => void; min: number; max: number; label: string }> = ({
  value,
  onChange,
  min,
  max,
  label,
}) => {
  const { t } = useApp();
  const n = Number(value) || min;
  const step = (by: number) => onChange(String(Math.min(max, Math.max(min, n + by))));
  const button = 'w-12 h-12 shrink-0 rounded-full bg-surface-3 flex items-center justify-center active:scale-95 transition-transform disabled:opacity-40';
  return (
    <div className="mt-3 h-16 px-2 rounded-full bg-surface-2 flex items-center gap-2">
      <button type="button" aria-label={t('Kamaytirish', 'Меньше', 'Less')} disabled={n <= min} onClick={() => step(-1)} className={button}>
        <Minus size={20} />
      </button>
      <input
        type="number"
        inputMode="numeric"
        aria-label={label}
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 min-w-0 bg-transparent text-center text-[22px] font-extrabold tabular text-ink focus:outline-none"
      />
      <button type="button" aria-label={t('Ko‘paytirish', 'Больше', 'More')} disabled={n >= max} onClick={() => step(1)} className={button}>
        <Plus size={20} />
      </button>
    </div>
  );
};

export const FormError: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div role="alert" className="p-4 rounded-[18px] bg-coral-soft text-[15px] font-semibold text-coral">
    {children}
  </div>
);
