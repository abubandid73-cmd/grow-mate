import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Target, Plus, ChevronDown, AlignLeft, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { goalCategories, uzbekRegions } from '../services/initialData';
import { GenderPreference, GoalFormat } from '../types';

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
  const [location, setLocation] = useState('Chilonzor');
  const [customLocation, setCustomLocation] = useState('');
  const [daysPreset, setDaysPreset] = useState<number | 'other'>(30);
  const [customDays, setCustomDays] = useState('45');
  const [description, setDescription] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      if (uzbekRegions.includes(editingGoalPost.location)) {
        setLocation(editingGoalPost.location);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!title.trim()) {
      setErrorMsg('Iltimos, maqsad nomini kiriting.');
      return;
    }
    if (wordCount > 5) {
      setErrorMsg("Maqsad nomi maksimum 5 ta so'zdan iborat bo'lishi kerak.");
      return;
    }
    const finalCategory =
      categoryId === 'other' ? customCategory.trim() : categoryId;
    if (!finalCategory) {
      setErrorMsg("Iltimos, o'z kategoriyangiz nomini yozing.");
      return;
    }
    const finalSubcategory =
      categoryId === 'other' || subcategoryId === 'other'
        ? customSubcategory.trim() || finalCategory
        : subcategoryId;
    const finalLocation =
      location === 'other' ? customLocation.trim() : location;
    if (!finalLocation) {
      setErrorMsg('Iltimos, hudud nomini yozing.');
      return;
    }
    if (!description.trim()) {
      setErrorMsg('Maqsadingiz haqida qisqacha tavsif yozing.');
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

    if (editingGoalPost) {
      updateGoalPost(editingGoalPost.id, {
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
      addGoalPost({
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
    }
    setIsSubmitting(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="pb-28 px-4 pt-3 space-y-4 max-w-md mx-auto"
    >
      {editingGoalPost && (
        <div className="p-3 rounded-2xl bg-[#EAF0FF] border border-[#4778F5]/30 flex items-center justify-between text-xs">
          <span className="font-bold text-[#315ED1]">
            ✏️ Maqsad tahrirlanmoqda: {editingGoalPost.title}
          </span>
          <button
            type="button"
            onClick={() => {
              setEditingGoalPost(null);
              setTitle('');
              setDescription('');
            }}
            className="text-[#4778F5] font-bold underline"
          >
            Yangi yaratish
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-3 rounded-2xl bg-[#E45D65]/12 border border-[#E45D65]/30 text-xs font-semibold text-[#E45D65]"
        >
          {errorMsg}
        </div>
      )}

      {/* 1. Maqsad nomi (Max 5 words) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between px-1">
          <label
            htmlFor="goal-title"
            className="flex items-center gap-1.5 text-[13px] font-bold text-[#17191F]"
          >
            <Target size={16} className="text-[#17191F]" />
            <span>{t('Maqsad nomi', 'Название цели', 'Goal Title')}</span>
          </label>
          <span
            className={`text-[11px] font-semibold ${
              wordCount > 5 ? 'text-[#E45D65]' : 'text-[#777E8B]'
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
            <label className="block px-1 text-[12px] font-semibold text-[#777E8B]">
              {t('Kategoriya', 'Категория', 'Category')}
            </label>
            <div className="relative">
              <select
                aria-label="Kategoriya"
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
                className="w-full h-[52px] px-3.5 pr-8 rounded-2xl bg-white border border-[#E9EBF0] text-[13px] font-semibold text-[#17191F] appearance-none focus:outline-none focus:border-[#4778F5]"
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
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#17191F]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block px-1 text-[12px] font-semibold text-[#777E8B]">
              {t('Sub kategoriya', 'Подкатегория', 'Sub-category')}
            </label>
            <div className="relative">
              <select
                aria-label="Sub kategoriya"
                value={categoryId === 'other' ? 'other' : subcategoryId}
                onChange={(e) => {
                  setSubcategoryId(e.target.value);
                  setErrorMsg(null);
                }}
                className="w-full h-[52px] px-3.5 pr-8 rounded-2xl bg-white border border-[#E9EBF0] text-[13px] font-semibold text-[#17191F] appearance-none focus:outline-none focus:border-[#4778F5]"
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
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#777E8B]"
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
        <label className="block px-1 text-[12px] font-semibold text-[#777E8B]">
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
                    ? 'bg-[#EAF0FF] border-[#4778F5] text-[#4778F5] shadow-2xs'
                    : 'bg-white border-[#E9EBF0] text-[#17191F] hover:bg-[#F7F8FA]'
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
          <label className="block px-1 text-[12px] font-semibold text-[#777E8B]">
            {t('Format', 'Формат', 'Format')}
          </label>
          <div className="relative">
            <select
              aria-label="Format"
              value={format}
              onChange={(e) => setFormat(e.target.value as GoalFormat)}
              className="w-full h-[52px] px-3.5 pr-8 rounded-2xl bg-white border border-[#E9EBF0] text-[13px] font-semibold text-[#17191F] appearance-none focus:outline-none focus:border-[#4778F5]"
            >
              <option value="online">Online</option>
              <option value="offline">Offline</option>
              <option value="hybrid">{t('Aralash (Hybrid)', 'Гибрид', 'Hybrid')}</option>
            </select>
            <ChevronDown
              size={16}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#777E8B]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block px-1 text-[12px] font-semibold text-[#777E8B]">
            {t('Jins (Gender)', 'Пол (Gender)', 'Gender')}
          </label>
          <div className="relative">
            <select
              aria-label="Gender"
              value={gender}
              onChange={(e) => setGender(e.target.value as GenderPreference)}
              className="w-full h-[52px] px-3.5 pr-8 rounded-2xl bg-white border border-[#E9EBF0] text-[13px] font-semibold text-[#17191F] appearance-none focus:outline-none focus:border-[#4778F5]"
            >
              <option value="any">{t("Farqi yo'q", 'Не важно', 'Any')}</option>
              <option value="male">{t('Faqat yigitlar', 'Только парни', 'Male only')}</option>
              <option value="female">{t('Faqat qizlar', 'Только девушки', 'Female only')}</option>
            </select>
            <ChevronDown
              size={16}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#777E8B]"
            />
          </div>
        </div>
      </div>

      {/* Hudud selector */}
      <div className="space-y-1.5">
        <label className="block px-1 text-[12px] font-semibold text-[#777E8B]">
          {t('Hudud', 'Регион / Город', 'Location')}
        </label>
        <div className="relative">
          <select
            aria-label="Hudud"
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              setErrorMsg(null);
            }}
            className="w-full h-[52px] px-3.5 pr-8 rounded-2xl bg-white border border-[#E9EBF0] text-[13px] font-semibold text-[#17191F] appearance-none focus:outline-none focus:border-[#4778F5]"
          >
            {uzbekRegions.map((reg) => (
              <option key={reg} value={reg}>
                {reg}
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
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#777E8B]"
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
        <label className="block px-1 text-[12px] font-semibold text-[#777E8B]">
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
                    ? 'bg-[#EAF0FF] border-[#4778F5] text-[#4778F5] shadow-2xs'
                    : 'bg-white border-[#E9EBF0] text-[#17191F] hover:bg-[#F7F8FA]'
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
            className="flex items-center gap-1.5 text-[13px] font-bold text-[#17191F]"
          >
            <AlignLeft size={16} />
            <span>{t('Tavsif', 'Описание', 'Description')}</span>
          </label>
          <span className="text-[11px] font-medium text-[#777E8B]">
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
          className="w-full rounded-2xl bg-white border border-[#E9EBF0] p-4 text-[13px] text-[#17191F] placeholder-[#777E8B] focus:outline-none focus:border-[#4778F5] resize-none"
        />
        <p className="text-[11px] text-[#777E8B] px-1">
          {t(
            "Matn maksimum 320 ta belgidan iborat bo'lishi kerak.",
            'Максимум 320 символов.',
            'Maximum 320 characters.'
          )}
        </p>
      </div>

      {/* 7. Bottom Primary Blue Submit Button */}
      <motion.button
        whileTap={{ scale: 0.98 }}
        type="submit"
        disabled={isSubmitting}
        className="w-full h-[54px] rounded-2xl bg-[#4778F5] hover:bg-[#315ED1] disabled:bg-[#777E8B] text-white font-bold text-[15px] shadow-glow-blue flex items-center justify-center gap-2 transition-all"
      >
        <Check size={19} className="stroke-[2.8]" />
        <span>
          {editingGoalPost
            ? t("O'zgarishlarni saqlash", 'Сохранить изменения', 'Save Changes')
            : t("Saqlash va e'lon qilish", 'Сохранить и опубликовать', 'Save & Publish Goal')}
        </span>
      </motion.button>
    </form>
  );
};
