import React, { useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { goalCategories } from '../../services/initialData';
import { REGION_NAMES, canonicalRegion } from '../../services/regions';
import { Team } from '../../types';
import { PrimaryButton } from '../ui';
import { CategoryTiles, FormCard, FormIcon, FormError, RegionSelect, bigInputClass } from '../ui/form';

/** New club, or changing one (`team`). */
export const TeamSheet: React.FC<{ team?: Team }> = ({ team }) => {
  const { t, user, createTeam, updateTeam, deleteTeam, customCategories, addCustomCategory, customLocations, addCustomLocation } = useApp();

  const known = (list: string[], v: string) => !v || list.includes(v);
  const region = canonicalRegion(team ? team.location : user.location);
  const regionKnown = known([...REGION_NAMES, ...customLocations], region);
  const categoryKnown = known([...goalCategories.map((c) => c.id), ...customCategories], team?.categoryId || '');

  const [name, setName] = useState(team?.name || '');
  const [goal, setGoal] = useState(team?.goal || '');
  const [category, setCategory] = useState(categoryKnown ? team?.categoryId || 'education' : 'other');
  const [ownCategory, setOwnCategory] = useState(categoryKnown ? '' : team?.categoryId || '');
  const [location, setLocation] = useState(regionKnown ? region || 'Toshkent' : team ? 'other' : 'Toshkent');
  const [ownLocation, setOwnLocation] = useState(team && !regionKnown ? team.location : '');
  // A club cannot get smaller than the people already in it.
  const min = Math.max(3, team?.memberIds.length || 0);
  const max = Math.max(25, min);
  const [capacity, setCapacity] = useState(Math.max(min, team?.capacity || 8));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const draftId = useRef(`team-${Date.now()}`);

  const save = async () => {
    if (saving || !name.trim()) return;
    if (category === 'other' && !ownCategory.trim()) {
      setError(t('Yo‘nalish nomini yozing.', 'Напишите направление.', 'Type a category.'));
      return;
    }
    if (location === 'other' && !ownLocation.trim()) {
      setError(t('Hudud nomini yozing.', 'Напишите регион.', 'Type a location.'));
      return;
    }
    if (category === 'other') addCustomCategory(ownCategory.trim());
    if (location === 'other') addCustomLocation(ownLocation.trim());
    const data = {
      name: name.trim(),
      goal: goal.trim() || t('Birgalikda maqsadga erishish', 'Вместе к цели', 'Reaching the goal together'),
      categoryId: category === 'other' ? ownCategory.trim() : category,
      location: location === 'other' ? ownLocation.trim() : location,
      capacity,
    };
    setError('');
    setSaving(true);
    const saved = team ? await updateTeam(team.id, data) : await createTeam({ ...data, format: 'online' }, draftId.current);
    setSaving(false);
    if (!saved) {
      setError(
        t('Klub saqlanmadi. Internetni tekshirib, qayta bosing.', 'Клуб не сохранён. Проверьте интернет и нажмите ещё раз.', 'The club was not saved. Check your connection and tap again.')
      );
    }
  };

  return (
    <div className="pt-3 pb-1 space-y-3">
      <FormCard soft>
        <div className="flex items-center gap-4">
          <FormIcon categoryId={category} />
          <div className="flex-1 min-w-0">
            <label className="block mb-1 text-[14px] font-semibold text-muted" htmlFor="team-name">
              {t('Klub nomi', 'Название клуба', 'Club name')}
            </label>
            <input
              id="team-name"
              type="text"
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('IELTS tonggi klub', 'Утренний IELTS', 'IELTS morning club')}
              className={bigInputClass}
            />
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-line">
          <label className="block mb-1 text-[14px] font-semibold text-muted" htmlFor="team-goal">
            {t('Umumiy maqsad', 'Общая цель', 'Shared goal')}
          </label>
          <input
            id="team-goal"
            type="text"
            maxLength={120}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder={t('60 kunda Speaking 7.5', 'Speaking 7.5 за 60 дней', 'Speaking 7.5 in 60 days')}
            className="w-full bg-transparent text-[17px] font-semibold text-ink placeholder:text-dim focus:outline-none"
          />
        </div>
      </FormCard>

      <FormCard soft label={t('Yo‘nalish', 'Направление', 'Category')}>
        <CategoryTiles soft value={category} onChange={setCategory} />
        {category === 'other' && (
          <input
            type="text"
            maxLength={40}
            value={ownCategory}
            onChange={(e) => setOwnCategory(e.target.value)}
            placeholder={t('Yo‘nalish nomini yozing', 'Введите направление', 'Type a category')}
            className="w-full gm-input !bg-surface-3 mt-3"
          />
        )}
      </FormCard>

      <FormCard
        soft
        label={<label htmlFor="team-capacity">{t('A’zolar soni', 'Участников', 'Members')}</label>}
        aside={<span className="text-[24px] leading-none font-extrabold tabular text-ink">{capacity}</span>}
      >
        <input
          id="team-capacity"
          type="range"
          min={min}
          max={max}
          value={capacity}
          onChange={(e) => setCapacity(Number(e.target.value))}
          className="gm-range"
          style={{ ['--fill' as any]: `${max > min ? ((capacity - min) / (max - min)) * 100 : 100}%` }}
        />
      </FormCard>

      <FormCard soft label={t('Hudud', 'Регион', 'Location')}>
        <div className="[&_.gm-input]:!bg-surface-3">
          <RegionSelect value={location} onChange={setLocation} />
          {location === 'other' && (
            <input
              type="text"
              maxLength={40}
              value={ownLocation}
              onChange={(e) => setOwnLocation(e.target.value)}
              placeholder={t('Masalan: Onlayn', 'Например: Онлайн', 'e.g. Online')}
              className="w-full gm-input mt-3"
            />
          )}
        </div>
      </FormCard>

      {error && <FormError>{error}</FormError>}

      <div className="flex items-center gap-2.5 pt-1">
        <PrimaryButton disabled={!name.trim()} loading={saving} onClick={save} className="flex-1">
          {team ? t('Saqlash', 'Сохранить', 'Save') : t('Klub yaratish', 'Создать клуб', 'Create club')}
        </PrimaryButton>
        {team && (
          <button
            type="button"
            onClick={() => deleteTeam(team.id)}
            aria-label={t("O'chirish", 'Удалить', 'Delete')}
            className="w-16 h-16 shrink-0 rounded-full bg-coral-soft text-coral flex items-center justify-center"
          >
            <Trash2 size={22} />
          </button>
        )}
      </div>
    </div>
  );
};
