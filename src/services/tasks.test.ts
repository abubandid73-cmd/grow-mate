import { describe, expect, it } from 'vitest';
import { Task } from '../types';
import { groupTasks, openTaskStore, repairDate, time24 } from './tasks';

const task = (id: string, date: string, completed = false): Task => ({ id, title: id, date, completed, category: 'study' });

describe('tasks', () => {
  it('splits by day: today, left undone, later, done before', () => {
    const g = groupTasks(
      [task('done-today', '2026-12-14', true), task('today', '2026-12-14'), task('old', '2026-12-10'), task('yesterday', '2026-12-13'),
        task('later', '2026-12-20'), task('done-old', '2026-12-12', true)],
      '2026-12-14'
    );
    expect(g.today.map((x) => x.id)).toEqual(['today', 'done-today']);
    expect(g.missed.map((x) => x.id)).toEqual(['yesterday', 'old']);
    expect(g.upcoming.map((x) => x.id)).toEqual(['later']);
    expect(g.history.map((x) => x.id)).toEqual(['done-old']);
  });
  it('gives the old shared list to the last account only, once', () => {
    expect(openTaskStore(null, [task('a', '2026-12-10')], 'u1')).toEqual({ u1: [task('a', '2026-12-10')] });
    expect(openTaskStore({ u2: [] }, [task('a', '2026-12-10')], 'u1')).toEqual({ u2: [] });
    expect(openTaskStore(null, [], 'u1')).toEqual({});
  });
  it('repairs the wrong 1 November date from the id', () => {
    const made = new Date(2026, 11, 12, 15).getTime();
    expect(repairDate(task(`task-${made}`, '2026-11-01')).date).toBe('2026-12-12');
    expect(repairDate(task(`task-${made}`, '2026-12-13')).date).toBe('2026-12-13');
    expect(repairDate(task('ai-x', '2026-11-01')).date).toBe('2026-11-01');
  });
  it('reads old 12-hour times', () => {
    expect([time24('05:00 PM'), time24('12:15 AM'), time24('18:00'), time24(undefined)]).toEqual(['17:00', '00:15', '18:00', '']);
  });
});
