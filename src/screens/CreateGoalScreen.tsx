import React, { useState, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { goalCategories } from '../services/initialData';
import { GenderPreference, GoalFormat } from '../types';
import { REGION_NAMES, canonicalRegion } from '../services/regions';
import { IconButton, PrimaryButton, Screen, Segmented } from '../components/ui';
import { CategoryTiles, FormCard, FormIcon, FormError, RegionSelect, Stepper, bigInputClass } from '../components/ui/form';

const MAX_WORDS = 5;
const PEOPLE = [5, 10, 20];
const DAYS = [7, 30, 90];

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
    addCustomLocation,
    navigateBack,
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
        const saved = customCategories.includes(editingGoalPost.categoryId);
        setCategoryId(saved ? editingGoalPost.categoryId : 'other');
        setCustomCategory(saved ? '' : editingGoalPost.categoryId || '');
        setSubcategoryId('other');
        setCustomSubcategory(editingGoalPost.subcategoryId || '');
      }
      if (PEOPLE.includes(editingGoalPost.peopleNeeded)) {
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
      if (DAYS.includes(editingGoalPost.durationDays)) {
        setDaysPreset(editingGoalPost.durationDays);
      } else {
        setDaysPreset('other');
        setCustomDays(String(editingGoalPost.durationDays));
      }
      setDescription(editingGoalPost.description);
    }
  }, [editingGoalPost]);

  // An own category has no ready sub-categories: the person types one or leaves it empty.
  const subcategories = goalCategories.find((c) => c.id === categoryId)?.subcategories || [];
  const ownSubcategory = subcategories.length === 0 || subcategoryId === 'other';

  const wordCount = title.trim() ? title.trim().split(/\s+/).length : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!title.trim()) {
      setErrorMsg(t('Iltimos, maqsad nomini kiriting.', 'Введите название цели.', 'Enter a goal title.'));
      return;
    }
    if (wordCount > MAX_WORDS) {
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
      ownSubcategory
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
    if (ownSubcategory && customSubcategory.trim()) {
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

  const chooseCategory = (id: string) => {
    setCategoryId(id);
    setSubcategoryId(goalCategories.find((c) => c.id === id)?.subcategories[0]?.id || 'other');
    setErrorMsg(null);
  };
  const close = () => {
    navigateBack();
    setEditingGoalPost(null);
  };
  const numbers = (presets: number[]) => [
    ...presets.map((n) => ({ id: String(n), label: String(n) })),
    { id: 'other', label: t('Boshqa', 'Другое', 'Other') },
  ];
  const pickNumber = (set: (v: number | 'other') => void) => (id: string) => set(id === 'other' ? 'other' : Number(id));
  const words = t("so'z", 'слов', 'words');
  const chips = [
    ...subcategories.map((s) => ({ id: s.id, label: s.label[language] || s.label.uz })),
    ...customSubcategories.map((s) => ({ id: s, label: s })),
    { id: 'other', label: t('Boshqa', 'Другое', 'Other') },
  ];

  return (
    <Screen withNav={false}>
      <div className="relative flex items-center justify-center">
        <IconButton label={t('Yopish', 'Закрыть', 'Close')} onClick={close} className="absolute left-0">
          <X size={24} />
        </IconButton>
        <h1 className="h-14 flex items-center text-[22px] font-extrabold">
          {editingGoalPost ? t("E'lonni tahrirlash", 'Правка объявления', 'Edit post') : t("Yangi e'lon", 'Новое объявление', 'New post')}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3">
        <FormCard>
          <div className="flex items-center gap-4">
            <FormIcon categoryId={categoryId} />
            <div className="flex-1 min-w-0">
              <label htmlFor="goal-title" className="block mb-1 text-[14px] font-semibold text-muted">
                {t('Maqsad nomi', 'Название цели', 'Goal title')}
              </label>
              <input
                id="goal-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder={t('IELTS 7 birga', 'IELTS 7 вместе', 'IELTS 7 together')}
                className={bigInputClass}
              />
            </div>
          </div>
          {/* One dash per word: the limit is seen filling up, not only read. */}
          <div className="mt-4 flex items-center gap-1.5">
            {Array.from({ length: MAX_WORDS }, (_, i) => (
              <span
                key={i}
                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                  wordCount > MAX_WORDS ? 'bg-coral' : i < wordCount ? 'bg-accent' : 'bg-surface-3'
                }`}
              />
            ))}
            <span className={`ml-2 text-[13px] font-semibold tabular ${wordCount > MAX_WORDS ? 'text-coral' : 'text-muted'}`}>
              {wordCount}/{MAX_WORDS} {words}
            </span>
          </div>
        </FormCard>

        <FormCard label={t('Yo‘nalish', 'Направление', 'Category')}>
          <CategoryTiles value={categoryId} onChange={chooseCategory} />
          {categoryId === 'other' && (
            <input
              type="text"
              maxLength={40}
              value={customCategory}
              onChange={(e) => {
                setCustomCategory(e.target.value);
                setErrorMsg(null);
              }}
              placeholder={t("Yo‘nalish, masalan: San'at", 'Направление, например: Искусство', 'Category, e.g. Art')}
              className="w-full gm-input mt-3"
            />
          )}
          {subcategories.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {chips.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={subcategoryId === s.id}
                  onClick={() => {
                    setSubcategoryId(s.id);
                    setErrorMsg(null);
                  }}
                  className={`h-11 px-4 max-w-full truncate rounded-full text-[15px] font-bold transition-colors ${
                    subcategoryId === s.id ? 'bg-invert text-invert-ink' : 'bg-surface-2 text-muted'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}
          {ownSubcategory && (
            <input
              type="text"
              maxLength={40}
              value={customSubcategory}
              onChange={(e) => setCustomSubcategory(e.target.value)}
              placeholder={t('Aniqroq: Grafik dizayn', 'Точнее: Графический дизайн', 'More exactly: Graphic design')}
              className="w-full gm-input mt-3"
            />
          )}
        </FormCard>

        <FormCard label={t('Necha kishi kerak?', 'Сколько человек нужно?', 'How many people?')}>
          <Segmented options={numbers(PEOPLE)} value={String(peoplePreset)} onChange={pickNumber(setPeoplePreset)} />
          {peoplePreset === 'other' && (
            <Stepper value={customPeople} onChange={setCustomPeople} min={2} max={1000} label={t('Kishilar soni', 'Количество людей', 'Number of people')} />
          )}
        </FormCard>

        <FormCard label={t('Necha kun?', 'На сколько дней?', 'How many days?')}>
          <Segmented options={numbers(DAYS)} value={String(daysPreset)} onChange={pickNumber(setDaysPreset)} />
          {daysPreset === 'other' && (
            <Stepper value={customDays} onChange={setCustomDays} min={1} max={999} label={t('Kunlar soni', 'Количество дней', 'Number of days')} />
          )}
        </FormCard>

        <FormCard label={t('Qanday uchrashasiz?', 'Как встречаетесь?', 'How do you meet?')}>
          <Segmented<GoalFormat>
            value={format}
            onChange={setFormat}
            options={[
              { id: 'online', label: t('Onlayn', 'Онлайн', 'Online') },
              { id: 'offline', label: t('Oflayn', 'Офлайн', 'Offline') },
              { id: 'hybrid', label: t('Aralash', 'Гибрид', 'Hybrid') },
            ]}
          />
          <div className="mt-3">
            <RegionSelect
              value={location}
              onChange={(v) => {
                setLocation(v);
                setErrorMsg(null);
              }}
            />
          </div>
          {location === 'other' && (
            <input
              type="text"
              maxLength={40}
              value={customLocation}
              onChange={(e) => {
                setCustomLocation(e.target.value);
                setErrorMsg(null);
              }}
              placeholder={t('Hududni yozing', 'Введите город или регион', 'Enter a location')}
              className="w-full gm-input mt-3"
            />
          )}
        </FormCard>

        <FormCard label={t('Kimlar uchun?', 'Для кого?', 'Who is it for?')}>
          <Segmented<GenderPreference>
            value={gender}
            onChange={setGender}
            options={[
              { id: 'any', label: t('Hamma', 'Все', 'Everyone') },
              { id: 'male', label: t('Yigitlar', 'Парни', 'Men') },
              { id: 'female', label: t('Qizlar', 'Девушки', 'Women') },
            ]}
          />
        </FormCard>

        <FormCard
          label={<label htmlFor="goal-desc">{t('Tavsif', 'Описание', 'Description')}</label>}
          aside={<span className="text-[13px] font-semibold tabular text-muted">{description.length}/320</span>}
        >
          <textarea
            id="goal-desc"
            value={description}
            onChange={(e) => {
              setDescription(e.target.value.slice(0, 320));
              setErrorMsg(null);
            }}
            placeholder={t('Maqsadingiz haqida yozing', 'Опишите вашу цель', 'Write about your goal')}
            rows={4}
            className="w-full gm-input"
          />
        </FormCard>

        {/* Next to the button: at the top of this long form nobody would see it. */}
        {errorMsg && <FormError>{errorMsg}</FormError>}

        <div className="pt-3">
          <PrimaryButton type="submit" loading={isSubmitting}>
            {editingGoalPost
              ? t("O'zgarishlarni saqlash", 'Сохранить изменения', 'Save changes')
              : t("Saqlash va e'lon qilish", 'Сохранить и опубликовать', 'Save & publish')}
          </PrimaryButton>
        </div>
      </form>
    </Screen>
  );
};
