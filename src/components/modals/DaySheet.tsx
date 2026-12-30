import React from 'react';
import { Camera, Check, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';

/** One day of the week row on Home: what was checked in and what was planned. */
export const DaySheet: React.FC<{ date: string }> = ({ date }) => {
  const { t, today, tasks, myCheckIns, toggleTask, openModal, closeModal, setCurrentScreen } = useApp();
  const checkIn = myCheckIns.find((c) => c.date === date);
  const dayTasks = tasks.filter((tk) => tk.date === date);
  const isToday = date === today;
  const heading = (text: string) => <h3 className="pt-1 text-[15px] font-bold text-muted">{text}</h3>;
  const rowClass = 'w-full px-4 py-3 rounded-2xl bg-surface-2 border border-line flex items-center gap-3 text-left';

  return (
    <div className="py-3 space-y-2 max-h-[60vh] overflow-y-auto no-scrollbar">
      {checkIn && (
        <>
          {heading('Check-in')}
          {checkIn.items.map((item, i) => (
            <div key={i} className={rowClass}>
              <Check size={18} strokeWidth={3} className="text-accent shrink-0" />
              <span className="flex-1 min-w-0 text-[16px] font-bold break-words">{item.title}</span>
              {item.minutes > 0 && (
                <span className="text-[14px] text-muted shrink-0">
                  {item.minutes} {t('daqiqa', 'мин', 'min')}
                </span>
              )}
            </div>
          ))}
        </>
      )}

      {dayTasks.length > 0 && (
        <>
          {heading(t('Vazifalar', 'Задачи', 'Tasks'))}
          {dayTasks.map((task) => (
            <button
              key={task.id}
              type="button"
              role="checkbox"
              aria-checked={task.completed}
              disabled={date < today}
              onClick={() => toggleTask(task.id)}
              className={rowClass}
            >
              <span
                className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                  task.completed ? 'bg-accent text-accent-ink' : 'border border-line-strong'
                }`}
              >
                {task.completed && <Check size={15} strokeWidth={3} />}
              </span>
              <span className={`flex-1 min-w-0 text-[16px] font-bold break-words ${task.completed ? 'line-through text-muted' : ''}`}>
                {task.title}
              </span>
            </button>
          ))}
        </>
      )}

      {!checkIn && !dayTasks.length && (
        <p className="py-5 text-center text-[15px] text-muted">
          {date > today
            ? t('Bu kun hali kelmagan', 'Этот день ещё не наступил', 'This day is still ahead')
            : isToday
            ? t('Bugun hali hech narsa belgilanmagan', 'Сегодня пока ничего не отмечено', 'Nothing marked today yet')
            : t('Bu kuni hech narsa belgilanmagan', 'В этот день ничего не отмечено', 'Nothing was marked that day')}
        </p>
      )}

      {isToday && (
        <div className="pt-2 space-y-2">
          {!checkIn && (
            <button
              type="button"
              onClick={() => {
                closeModal();
                setCurrentScreen('checkin');
              }}
              className="w-full h-12 rounded-full gm-pill-accent !shadow-none text-[16px] font-bold flex items-center justify-center gap-2"
            >
              <Camera size={17} /> {t('Check-in qilish', 'Сделать чек-ин', 'Check in')}
            </button>
          )}
          <button
            type="button"
            onClick={() => openModal('quick-add')}
            className="w-full h-12 rounded-full bg-surface-2 border border-line text-[16px] font-bold flex items-center justify-center gap-1.5"
          >
            <Plus size={17} /> {t("Vazifa qo'shish", 'Добавить задачу', 'Add a task')}
          </button>
        </div>
      )}
    </div>
  );
};
