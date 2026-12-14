import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Target, Plus, ChevronDown, AlignLeft, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { goalCategories } from '../services/initialData';
import { GenderPreference, GoalFormat } from '../types';
import { REGION_NAMES, canonicalRegion, regionLabel } from '../services/regions';

export const CreateGoalScreen: React.FC = () => {
  const {
    addGoalPost,
    updateGoalPost,
    editingGoalPost,
    setEditingGoalPost,
    customCategories,
    addCustomCategory,
    customSubcategories,
    addCustomSubcategory,
    customLocations,
    addCustomLocation,
    language,
    user,
    t,
  } = useApp();

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('education');
  const [customCategory, setCustomCategory] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('data');
  const [customSubcategory, setCustomSubcategory] = useState('');
  const [peoplePreset, setPeoplePreset] = useState<number | 'other'>(5);
  const [customPeople, setCustomPeople] = useState('15');
  const [format, setFormat] = useState<GoalFormat>('online');
  const [gender, setGender] = useState<GenderPreference>('any');
  const [location, setLocation] = useState(() => {
    const mine = canonicalRegion(user.location);
    return REGION_NAMES.includes(mine) ? mine : REGION_NAMES[0];
  });
  const [customLocation, setCustomLocation] = useState('');
  const [daysPreset, setDaysPreset] = useState<number | 'other'>(30);
  const [customDays, setCustomDays] = useState('45');
  const [description, setDescription] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const draftId = useRef('');

  useEffect(() => {
    if (editingGoalPost) {
      setTitle(editingGoalPost.title);
      const foundCat = goalCategories.find((c) => c.id === editingGoalPost.categoryId);
      if (foundCat) {
        setCategoryId(editingGoalPost.categoryId);
        const foundSub = foundCat.subcategories.find(
          (s) => s.id === editingGoalPost.subcategoryId
        );
        if (foundSub) {
          setSubcategoryId(editingGoalPost.subcategoryId || foundCat.subcategories[0].id);
        } else {
          setSubcategoryId('other');
          setCustomSubcategory(editingGoalPost.subcategoryId || '');
        }
      } else {
        setCategoryId('other');
        setCustomCategory(editingGoalPost.categoryId || '');
        setSubcategoryId('other');
        setCustomSubcategory(editingGoalPost.subcategoryId || '');
      }
      if ([5, 10, 20].includes(editingGoalPost.peopleNeeded)) {
        setPeoplePreset(editingGoalPost.peopleNeeded);
      } else {
        setPeoplePreset('other');
        setCustomPeople(String(editingGoalPost.peopleNeeded));
      }
      setFormat(editingGoalPost.format);
      setGender(editingGoalPost.gender);
      if (REGION_NAMES.includes(canonicalRegion(editingGoalPost.location))) {
        setLocation(canonicalRegion(editingGoalPost.location));
      } else {
        setLocation('other');
        setCustomLocation(editingGoalPost.location || '');
      }
      if ([7, 30, 90].includes(editingGoalPost.durationDays)) {
        setDaysPreset(editingGoalPost.durationDays);
      } else {
        setDaysPreset('other');
        setCustomDays(String(editingGoalPost.durationDays));
      }
      setDescription(editingGoalPost.description);
    }
  }, [editingGoalPost]);

  const selectedCategory =
    goalCategories.find((c) => c.id === categoryId) || goalCategories[0];

  const wordCount = title.trim() ? title.trim().split(/\s+/).length : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!title.trim()) {
      setErrorMsg(t('Iltimos, maqsad nomini kiriting.', 'Введите название цели.', 'Enter a goal title.'));
      return;
    }
    if (wordCount > 5) {
      setErrorMsg(t("Maqsad nomi 5 ta so'zdan oshmasin.", 'Название: не больше 5 слов.', 'The title can have up to 5 words.'));
      return;
    }
    const finalCategory =
      categoryId === 'other' ? customCategory.trim() : categoryId;
    if (!finalCategory) {
      setErrorMsg(t("Iltimos, o'z kategoriyangiz nomini yozing.", 'Напишите название категории.', 'Enter your category.'));
      return;
    }
    const finalSubcategory =
      categoryId === 'other' || subcategoryId === 'other'
        ? customSubcategory.trim() || finalCategory
        : subcategoryId;
    const finalLocation =
      location === 'other' ? canonicalRegion(customLocation) : location;
    if (!finalLocation) {
      setErrorMsg(t('Iltimos, hudud nomini yozing.', 'Напишите регион.', 'Enter your region.'));
      return;
    }
    if (!description.trim()) {
      setErrorMsg(t('Maqsadingiz haqida qisqacha tavsif yozing.', 'Коротко опишите вашу цель.', 'Write a short description of your goal.'));
      return;
    }

    setIsSubmitting(true);
    if (categoryId === 'other' && customCategory.trim()) {
      addCustomCategory(customCategory.trim());
    }
    if ((categoryId === 'other' || subcategoryId === 'other') && customSubcategory.trim()) {
      addCustomSubcategory(customSubcategory.trim());
    }
    if (location === 'other' && customLocation.trim()) {
      addCustomLocation(customLocation.trim());
    }
    const peopleNeeded =
      peoplePreset === 'other' ? Math.max(2, Number(customPeople) || 5) : peoplePreset;
    const durationDays =
      daysPreset === 'other' ? Math.max(1, Number(customDays) || 30) : daysPreset;

    let saved: boolean;
    if (editingGoalPost) {
      saved = await updateGoalPost(editingGoalPost.id, {
        title: title.trim(),
        categoryId: finalCategory,
        subcategoryId: finalSubcategory,
        location: finalLocation,
        format,
        gender,
        durationDays,
        peopleNeeded,
        description: description.trim().slice(0, 320),
      });
    } else {
      draftId.current = draftId.current || `gp-${Date.now()}`;
      saved = await addGoalPost({
        title: title.trim(),
        categoryId: finalCategory,
        subcategoryId: finalSubcategory,
        location: finalLocation,
        format,
        gender,
        durationDays,
        peopleNeeded,
        description: description.trim().slice(0, 320),
      }, draftId.current);
    }
    setIsSubmitting(false);
    if (!saved) {
      setErrorMsg(
        t(
          "E'lon saqlanmadi. Internetni tekshirib, qayta bosing.",
          'Объявление не сохранено. Проверьте интернет и нажмите ещё раз.',
          'The post was not saved. Check your connection and tap again.'
        )
      );
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="pb-28 px-4 pt-3 space-y-4 max-w-md mx-auto"
    >
      {editingGoalPost && (
        <div className="p-3 rounded-2xl bg-accent-soft border border-accent-soft flex items-center justify-between text-[15px]">
          <span className="font-bold text-accent">
            ✏️ {t('Maqsad tahrirlanmoqda', 'Редактирование цели', 'Editing your post')}: {editingGoalPost.title}
          </span>
          <button
            type="button"
            onClick={() => {
              setEditingGoalPost(null);
              setTitle('');
              setDescription('');
            }}
            className="text-accent font-bold underline"
          >
            {t('Yangi yaratish', 'Создать новую', 'Start a new one')}
          </button>
        </div>
      )}

      {/* 1. Maqsad nomi (Max 5 words) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between px-1">
          <label
            htmlFor="goal-title"
            className="flex items-center gap-1.5 text-[13px] font-bold text-ink"
          >
            <Target size={16} className="text-ink" />
            <span>{t('Maqsad nomi', 'Название цели', 'Goal Title')}</span>
          </label>
          <span
            className={`text-[11px] font-semibold ${
              wordCount > 5 ? 'text-coral' : 'text-muted'
            }`}
          >
            {wordCount}/5 {t("so'z", 'слов', 'words')}
          </span>
        </div>

        <input
          id="goal-title"
          type="text"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setErrorMsg(null);
          }}
          placeholder={t(
            "Maqsad nomi, maksimum 5 ta so'z",
            'Название цели, максимум 5 слов',
            'Goal title, max 5 words'
          )}
          className="w-full gm-input"
        />
      </div>

      {/* 2. Kategoriya & Sub kategoriya */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block px-1 text-[12px] font-semibold text-muted">
              {t('Kategoriya', 'Категория', 'Category')}
            </label>
            <div className="relative">
              <select
                aria-label={t('Kategoriya', 'Категория', 'Category')}
                value={categoryId}
                onChange={(e) => {
                  const nextCat = e.target.value;
                  setCategoryId(nextCat);
                  setErrorMsg(null);
                  if (nextCat === 'other') {
                    setSubcategoryId('other');
                  } else {
                    const firstSub = goalCategories.find((c) => c.id === nextCat)?.subcategories[0];
                    if (firstSub) setSubcategoryId(firstSub.id);
                  }
                }}
                className="w-full h-[52px] px-3.5 pr-8 rounded-2xl bg-surface border border-line text-[13px] font-semibold text-ink appearance-none focus:outline-none focus:border-accent"
              >
                {goalCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.emoji} {cat.label[language] || cat.label.uz}
                  </option>
                ))}
                {customCategories.map((cCat) => (
                  <option key={cCat} value={cCat}>
                    🏷️ {cCat}
                  </option>
                ))}
                <option value="other">
                  {t("✨ Boshqa (o'zim yozaman)", '✨ Другое (ввести свое)', '✨ Other (write custom)')}
                </option>
              </select>
              <Plus
                size={17}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block px-1 text-[12px] font-semibold text-muted">
              {t('Sub kategoriya', 'Подкатегория', 'Sub-category')}
            </label>
            <div className="relative">
              <select
                aria-label={t('Sub kategoriya', 'Подкатегория', 'Sub-category')}
                value={categoryId === 'other' ? 'other' : subcategoryId}
                onChange={(e) => {
                  setSubcategoryId(e.target.value);
                  setErrorMsg(null);
                }}
                className="w-full h-[52px] px-3.5 pr-8 rounded-2xl bg-surface border border-line text-[13px] font-semibold text-ink appearance-none focus:outline-none focus:border-accent"
              >
                {categoryId !== 'other' &&
                  selectedCategory.subcategories.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.label[language] || sub.label.uz}
                    </option>
                  ))}
                {customSubcategories.map((cSub) => (
                  <option key={cSub} value={cSub}>
                    🏷️ {cSub}
                  </option>
                ))}
                <option value="other">
                  {t("✨ Boshqa (o'zim yozaman)", '✨ Другое (ввести свое)', '✨ Other (write custom)')}
                </option>
              </select>
              <Plus
                size={17}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
              />
            </div>
          </div>
        </div>

        {categoryId === 'other' && (
          <input
            type="text"
            value={customCategory}
            onChange={(e) => {
              setCustomCategory(e.target.value);
              setErrorMsg(null);
            }}
            placeholder={t(
              "Kategoriyani yozing (masalan: San'at, Tibbiyot, Musiqa...)",
              'Введите категорию (напр.: Искусство, Медицина...)',
              'Enter custom category (e.g. Art, Medicine, Music...)'
            )}
            className="w-full gm-input"
          />
        )}

        {(categoryId === 'other' || subcategoryId === 'other') && (
          <input
            type="text"
            value={customSubcategory}
            onChange={(e) => {
              setCustomSubcategory(e.target.value);
              setErrorMsg(null);
            }}
            placeholder={t(
              'Sub-kategoriyani yozing (masalan: Grafik dizayn, Arab tili...)',
              'Введите подкатегорию (напр.: Графический дизайн...)',
              'Enter custom sub-category (e.g. Graphic Design...)'
            )}
            className="w-full gm-input"
          />
        )}
      </div>

      {/* 3. Necha kishi kerak? (5 | 10 | 20 | Boshqa) */}
      <div className="space-y-1.5">
        <label className="block px-1 text-[12px] font-semibold text-muted">
          {t('Necha kishi kerak?', 'Сколько человек нужно?', 'How many people needed?')}
        </label>
        <div className="grid grid-cols-4 gap-2.5">
          {([5, 10, 20, 'other'] as const).map((item) => {
            const active = peoplePreset === item;
            return (
              <button
                type="button"
                key={String(item)}
                onClick={() => setPeoplePreset(item)}
                className={`h-[52px] rounded-2xl text-[14px] font-bold transition-all border ${
                  active
                    ? 'bg-accent-soft border-accent text-accent shadow-2xs'
                    : 'bg-surface border-line text-ink hover:bg-surface-2'
                }`}
              >
                {item === 'other' ? t('Boshqa', 'Другое', 'Other') : item}
              </button>
            );
          })}
        </div>
        {peoplePreset === 'other' && (
          <input
            type="number"
            min={2}
            max={1000}
            value={customPeople}
            onChange={(e) => setCustomPeople(e.target.value)}
            placeholder={t(
              'Kishilar sonini kiriting (masalan: 15)',
              'Введите количество людей (напр.: 15)',
              'Enter number of people (e.g. 15)'
            )}
            className="w-full gm-input mt-2"
          />
        )}
      </div>

      {/* 4. Format & Gender + Hudud */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="block px-1 text-[12px] font-semibold text-muted">
            {t('Format', 'Формат', 'Format')}
          </label>
          <div className="relative">
            <select
              aria-label={t('Format', 'Формат', 'Format')}
              value={format}
              onChange={(e) => setFormat(e.target.value as GoalFormat)}
              className="w-full h-[52px] px-3.5 pr-8 rounded-2xl bg-surface border border-line text-[13px] font-semibold text-ink appearance-none focus:outline-none focus:border-accent"
            >
              <option value="online">{t('Onlayn', 'Онлайн', 'Online')}</option>
              <option value="offline">{t('Oflayn', 'Офлайн', 'Offline')}</option>
              <option value="hybrid">{t('Aralash', 'Гибрид', 'Hybrid')}</option>
            </select>
            <ChevronDown
              size={16}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block px-1 text-[12px] font-semibold text-muted">
            {t('Jins', 'Пол', 'Gender')}
          </label>
          <div className="relative">
            <select
              aria-label={t('Jins', 'Пол', 'Gender')}
              value={gender}
              onChange={(e) => setGender(e.target.value as GenderPreference)}
              className="w-full h-[52px] px-3.5 pr-8 rounded-2xl bg-surface border border-line text-[13px] font-semibold text-ink appearance-none focus:outline-none focus:border-accent"
            >
              <option value="any">{t("Farqi yo'q", 'Не важно', 'Any')}</option>
              <option value="male">{t('Faqat yigitlar', 'Только парни', 'Male only')}</option>
              <option value="female">{t('Faqat qizlar', 'Только девушки', 'Female only')}</option>
            </select>
            <ChevronDown
              size={16}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
            />
          </div>
        </div>
      </div>

      {/* Hudud selector */}
      <div className="space-y-1.5">
        <label className="block px-1 text-[12px] font-semibold text-muted">
          {t('Hudud', 'Регион / Город', 'Location')}
        </label>
        <div className="relative">
          <select
            aria-label={t('Hudud', 'Регион', 'Location')}
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              setErrorMsg(null);
            }}
            className="w-full h-[52px] px-3.5 pr-8 rounded-2xl bg-surface border border-line text-[13px] font-semibold text-ink appearance-none focus:outline-none focus:border-accent"
          >
            {REGION_NAMES.map((reg) => (
              <option key={reg} value={reg}>
                {regionLabel(reg, language)}
              </option>
            ))}
            {customLocations.map((cLoc) => (
              <option key={cLoc} value={cLoc}>
                📍 {cLoc}
              </option>
            ))}
            <option value="other">
              {t("📍 Boshqa hudud (o'zim yozaman)", '📍 Другой регион (ввести свой)', '📍 Other location (write custom)')}
            </option>
          </select>
          <ChevronDown
            size={16}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
          />
        </div>
        {location === 'other' && (
          <input
            type="text"
            value={customLocation}
            onChange={(e) => {
              setCustomLocation(e.target.value);
              setErrorMsg(null);
            }}
            placeholder={t(
              'Hududni yozing (masalan: Andijon, Qarshi, Online...)',
              'Введите город или регион (напр.: Андижан, Онлайн...)',
              'Enter location (e.g. Andijan, Online...)'
            )}
            className="w-full gm-input mt-2"
          />
        )}
      </div>

      {/* 5. Necha kun? (7 | 30 | 90 | Boshqa) */}
      <div className="space-y-1.5">
        <label className="block px-1 text-[12px] font-semibold text-muted">
          {t('Necha kun?', 'На сколько дней?', 'Duration (Days)')}
        </label>
        <div className="grid grid-cols-4 gap-2.5">
          {([7, 30, 90, 'other'] as const).map((item) => {
            const active = daysPreset === item;
            return (
              <button
                type="button"
                key={String(item)}
                onClick={() => setDaysPreset(item)}
                className={`h-[52px] rounded-2xl text-[14px] font-bold transition-all border ${
                  active
                    ? 'bg-accent-soft border-accent text-accent shadow-2xs'
                    : 'bg-surface border-line text-ink hover:bg-surface-2'
                }`}
              >
                {item === 'other' ? t('Boshqa', 'Другое', 'Other') : item}
              </button>
            );
          })}
        </div>
        {daysPreset === 'other' && (
          <input
            type="number"
            min={1}
            max={999}
            value={customDays}
            onChange={(e) => setCustomDays(e.target.value)}
            placeholder={t(
              'Kunlar sonini kiriting (masalan: 60)',
              'Введите количество дней (напр.: 60)',
              'Enter number of days (e.g. 60)'
            )}
            className="w-full gm-input mt-2"
          />
        )}
      </div>

      {/* 6. Tavsif (Max 320 chars) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between px-1">
          <label
            htmlFor="goal-desc"
            className="flex items-center gap-1.5 text-[13px] font-bold text-ink"
          >
            <AlignLeft size={16} />
            <span>{t('Tavsif', 'Описание', 'Description')}</span>
          </label>
          <span className="text-[11px] font-medium text-muted">
            {description.length}/320
          </span>
        </div>

        <textarea
          id="goal-desc"
          value={description}
          onChange={(e) => {
            setDescription(e.target.value.slice(0, 320));
            setErrorMsg(null);
          }}
          placeholder={t(
            'Maqsadingiz haqida yozing',
            'Опишите вашу цель',
            'Write about your goal'
          )}
          rows={5}
          className="w-full rounded-2xl bg-surface border border-line p-4 text-[13px] text-ink placeholder-[#777E8B] focus:outline-none focus:border-accent resize-none"
        />
        <p className="text-[11px] text-muted px-1">
          {t(
            "Matn maksimum 320 ta belgidan iborat bo'lishi kerak.",
            'Максимум 320 символов.',
            'Maximum 320 characters.'
          )}
        </p>
      </div>

      {/* Next to the button: at the top of this long form nobody would see it. */}
      {errorMsg && (
        <div
          role="alert"
          className="p-3 rounded-2xl bg-coral-soft border border-coral text-[15px] font-semibold text-coral"
        >
          {errorMsg}
        </div>
      )}

      {/* 7. Bottom Primary Blue Submit Button */}
      <motion.button
        whileTap={{ scale: 0.98 }}
        type="submit"
        disabled={isSubmitting}
        className="w-full h-[54px] rounded-2xl bg-accent hover:bg-accent disabled:bg-dim text-white font-bold text-[15px] shadow-glow-blue flex items-center justify-center gap-2 transition-all"
      >
        <Check size={19} className="stroke-[2.8]" />
        <span>
          {isSubmitting
            ? t('Saqlanmoqda…', 'Сохраняем…', 'Saving…')
            : editingGoalPost
            ? t("O'zgarishlarni saqlash", 'Сохранить изменения', 'Save Changes')
            : t("Saqlash va e'lon qilish", 'Сохранить и опубликовать', 'Save & Publish Goal')}
        </span>
      </motion.button>
    </form>
  );
};
