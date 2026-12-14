import { Task } from '../types';

/** Every account's tasks on this phone, by user id. */
export type TaskStore = Record<string, Task[]>;

const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Up to 1.22 the form dated every new task 2026-11-01. The id holds when it was really made. */
export function repairDate(task: Task): Task {
  const made = Number(/^task-(\d{13})/.exec(task.id)?.[1]);
  if (task.date !== '2026-11-01' || !made) return task;
  return { ...task, date: dateKey(new Date(made)) };
}

/** The saved store; on the first start after 1.22 the old shared list goes to the account that was last signed in. */
export function openTaskStore(saved: TaskStore | null, oldList: Task[], owner: string): TaskStore {
  if (saved) return saved;
  return owner && oldList.length ? { [owner]: oldList.map(repairDate) } : {};
}

export interface TaskGroups {
  today: Task[];
  /** Not done on their day, newest first. */
  missed: Task[];
  upcoming: Task[];
  /** Done before today, newest first. */
  history: Task[];
}

export function groupTasks(tasks: Task[], today: string): TaskGroups {
  const newest = (a: Task, b: Task) => b.date.localeCompare(a.date);
  return {
    today: tasks.filter((x) => x.date === today).sort((a, b) => Number(a.completed) - Number(b.completed)),
    missed: tasks.filter((x) => x.date < today && !x.completed).sort(newest),
    upcoming: tasks.filter((x) => x.date > today).sort((a, b) => a.date.localeCompare(b.date)),
    history: tasks.filter((x) => x.date < today && x.completed).sort(newest),
  };
}

/** "05:00 PM" from older tasks → "17:00", which the time field needs; "" when there is no time. */
export function time24(time?: string): string {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec((time || '').trim());
  if (!m) return '';
  const half = m[3]?.toUpperCase();
  const h = half ? (Number(m[1]) % 12) + (half === 'PM' ? 12 : 0) : Number(m[1]);
  return `${String(h).padStart(2, '0')}:${m[2]}`;
}
