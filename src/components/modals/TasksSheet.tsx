import React, { useState } from 'react';
import { Check, Edit3, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Task } from '../../types';
import { groupTasks } from '../../services/tasks';
import { relativeDay } from '../../services/format';
import { Segmented } from '../ui';

/** Today's tasks first; undone ones from earlier days wait below, done ones are under History. */
export const TasksSheet: React.FC = () => {
  const { t, language, tasks, today, toggleTask, deleteTask, moveTaskToToday, openModal } = useApp();
  const [tab, setTab] = useState<'today' | 'history'>('today');
  const groups = groupTasks(tasks, today);

  const duration = (task: Task) =>
    (task.duration || '').replace(/^(\d+) min$/, (_, n) => t(`${n} daqiqa`, `${n} мин`, `${n} min`));
  const details = (task: Task, withDay: boolean) =>
    [withDay && relativeDay(task.date, today, language), duration(task)].filter(Boolean).join(' · ');

  const remove = (task: Task) => (
    <button
      type="button"
      onClick={() => deleteTask(task.id)}
      aria-label={t("O'chirish", 'Удалить', 'Delete')}
      className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-coral"
    >
      <Trash2 size={17} />
    </button>
  );
  const title = (task: Task, withDay: boolean) => (
    <div className="flex-1 min-w-0">
      <p className={`text-[16px] font-bold break-words ${task.completed ? 'line-through text-muted' : 'text-ink'}`}>{task.title}</p>
      <p className="mt-0.5 text-[13px] text-muted">{details(task, withDay)}</p>
    </div>
  );
  const rowClass = 'pl-4 pr-1.5 py-2.5 rounded-2xl bg-surface-2 border border-line';
  const heading = (text: string, count: number) => (
    <h3 className="pt-3 text-[15px] font-bold text-muted">
      {text} <span className="tabular">{count}</span>
    </h3>
  );

  const activeRow = (task: Task, withDay: boolean) => (
    <div key={task.id} className={`${rowClass} flex items-center gap-1`}>
      <button
        type="button"
        role="checkbox"
        aria-checked={task.completed}
        onClick={() => toggleTask(task.id)}
        className="flex-1 min-w-0 min-h-11 flex items-center gap-3 text-left"
      >
        <span
          className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
            task.completed ? 'bg-accent text-accent-ink' : 'border border-line-strong'
          }`}
        >
          {task.completed && <Check size={15} strokeWidth={3} />}
        </span>
        {title(task, withDay)}
      </button>
      <button
        type="button"
        onClick={() => openModal('task-detail', task)}
        aria-label={t('Tahrirlash', 'Изменить', 'Edit')}
        className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-muted"
      >
        <Edit3 size={17} />
      </button>
      {remove(task)}
    </div>
  );

  const empty = (text: string) => <p className="py-5 text-center text-[15px] text-muted">{text}</p>;

  return (
    <div className="py-3.5 space-y-3">
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { id: 'today', label: t('Bugun', 'Сегодня', 'Today') },
          { id: 'history', label: t('Tarix', 'История', 'History') },
        ]}
      />

      <div className="space-y-2 max-h-[52vh] overflow-y-auto no-scrollbar">
        {tab === 'today' ? (
          <>
            {groups.today.length
              ? groups.today.map((task) => activeRow(task, false))
              : empty(t('Bugunga vazifa yo‘q', 'На сегодня задач нет', 'No tasks for today'))}

            {groups.missed.length > 0 && heading(t('Qolib ketgan', 'Не сделано', 'Left undone'), groups.missed.length)}
            {groups.missed.map((task) => (
              <div key={task.id} className={rowClass}>
                <div className="flex items-center gap-1">
                  {title(task, true)}
                  {remove(task)}
                </div>
                <button
                  type="button"
                  onClick={() => moveTaskToToday(task.id)}
                  className="mt-1.5 mb-1 h-10 px-4 rounded-full bg-accent-soft text-accent text-[14px] font-bold"
                >
                  {t("Bugunga o'tkazish", 'Перенести на сегодня', 'Move to today')}
                </button>
              </div>
            ))}

            {groups.upcoming.length > 0 && heading(t('Keyingi kunlar', 'Позже', 'Later'), groups.upcoming.length)}
            {groups.upcoming.map((task) => activeRow(task, true))}
          </>
        ) : groups.history.length ? (
          groups.history.map((task) => (
            <div key={task.id} className={`${rowClass} flex items-center gap-1`}>
              {title(task, true)}
              {remove(task)}
            </div>
          ))
        ) : (
          empty(t('Bajarilgan vazifalar ertasi kuni shu yerga o‘tadi', 'Выполненные задачи появятся здесь на следующий день', 'Finished tasks move here the next day'))
        )}
      </div>

      <button
        type="button"
        onClick={() => openModal('quick-add')}
        className="w-full h-12 rounded-full gm-btn-primary text-[16px] font-bold flex items-center justify-center gap-1.5"
      >
        <Plus size={17} />
        {t("Yangi vazifa qo'shish", 'Добавить задачу', 'Add a task')}
      </button>
    </div>
  );
};
