import { describe, expect, it } from 'vitest';
import { scrubPost, scrubTeam } from './account';

const post = {
  title: 'IELTS',
  authorId: 'owner',
  memberIds: ['owner', 'gone'],
  members: [{ id: 'owner', name: 'O' }, { id: 'gone', name: 'G' }],
  pendingRequests: [{ userId: 'gone', userName: 'G' }],
  likedByIds: ['gone', 'x'],
  comments: [{ id: 'c1', authorId: 'gone', text: 'hi' }, { id: 'c2', authorId: 'x', text: 'yo' }],
};

describe('scrubPost', () => {
  it('removes the user from fields and from the payload mirror', () => {
    const update = scrubPost({ ...post, payload: JSON.stringify(post) }, 'gone')!;
    expect(update.memberIds).toEqual(['owner']);
    expect(update.members).toEqual([{ id: 'owner', name: 'O' }]);
    expect(update.pendingRequests).toEqual([]);
    expect(update.likedByIds).toEqual(['x']);
    expect(update.comments.map((c: any) => c.id)).toEqual(['c2']);
    const payload = JSON.parse(update.payload);
    expect(payload.title).toBe('IELTS');
    expect(payload.memberIds).toEqual(['owner']);
    expect(payload.comments).toHaveLength(1);
    expect(update.title).toBeUndefined();
  });

  it('returns null when the post holds nothing about the user', () => {
    expect(scrubPost({ ...post, payload: JSON.stringify(post) }, 'stranger')).toBeNull();
  });
});

describe('scrubTeam', () => {
  it('drops membership, invites and role', () => {
    const team = { memberIds: ['a', 'gone'], invitedUserIds: ['gone'], memberRoles: { a: 'owner', gone: 'member' } };
    const update = scrubTeam(team, 'gone')!;
    expect(update.memberIds).toEqual(['a']);
    expect(update.invitedUserIds).toEqual([]);
    expect(update.memberRoles).toEqual({ a: 'owner' });
  });
});
