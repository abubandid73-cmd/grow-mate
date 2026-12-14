import { describe, expect, it } from 'vitest';
import { mergeAccount, mergeSection, same } from './accountMerge';

const a = { id: 'a', done: false };
const b = { id: 'b', done: false };
const c = { id: 'c', done: false };

describe('merging account data', () => {
  it('key order does not matter', () => {
    expect(same({ x: 1, y: { p: 1, q: 2 } }, { y: { q: 2, p: 1 }, x: 1 })).toBe(true);
  });
  it('first meeting: a new phone takes the server copy, lists keep both sides', () => {
    expect(mergeSection('profile', undefined, { xp: 0 }, { xp: 250 })).toEqual({ xp: 250 });
    expect(mergeSection('tasks', undefined, [a], [b])).toEqual([a, b]);
    expect(mergeSection('tasks', undefined, [], [b])).toEqual([b]);
    expect(mergeSection('tasks', undefined, [a], undefined)).toEqual([a]);
  });
  it('one side changed: that side wins', () => {
    expect(mergeSection('tasks', [a, b], [a, b], [a])).toEqual([a]);
    expect(mergeSection('tasks', [a, b], [b], [a, b])).toEqual([b]);
    expect(mergeSection('profile', { xp: 1 }, { xp: 5 }, { xp: 1 })).toEqual({ xp: 5 });
  });
  it('two phones agree on the order of a list', () => {
    expect(mergeSection('tasks', [a, b], [a, b], [b, a])).toEqual([b, a]);
    expect(mergeSection('tasks', [b, a], [a, b], [b, a])).toEqual([a, b]);
  });
  it('both changed: nothing is lost and a deleted task stays deleted', () => {
    const doneA = { ...a, done: true };
    expect(mergeSection('tasks', [a, b], [c, doneA, b], [a])).toEqual([c, doneA]);
    expect(mergeSection('tasks', [a, b], [a], [a, { ...b, done: true }])).toEqual([a, { ...b, done: true }]);
    expect(mergeSection('profile', { xp: 1, bio: 'x' }, { xp: 5, bio: 'x' }, { xp: 1, bio: 'y' })).toEqual({ xp: 5, bio: 'y' });
    expect(mergeSection('aiPlan', { t: 1, w: 1 }, { t: 2, w: 1 }, { t: 1, w: 3 })).toEqual({ t: 2, w: 1 });
  });
  it('merging again changes nothing', () => {
    const once = mergeAccount({ tasks: [a, b] }, { tasks: [c, a, b] }, { tasks: [a] });
    expect(mergeAccount(once, once, once)).toEqual(once);
  });
  it('keeps sections written by a newer app', () => {
    expect(mergeAccount(null, { tasks: [a] }, { later: [1] })).toEqual({ later: [1], tasks: [a] });
  });
});
