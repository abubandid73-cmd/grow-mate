import { describe, expect, it } from 'vitest';
import { AgentUser, analysisMessage, checkinMessage, joinMessage, listMessage, sortForList, summarize, userCard } from './adminAgent';

// 2026-12-16 12:00 in Tashkent.
const NOW = Date.parse('2026-12-16T07:00:00Z');
const at = (day: string) => Date.parse(`${day}T07:00:00Z`);

const user = (over: Partial<AgentUser> = {}): AgentUser => ({
  uid: 'u1',
  name: 'Ali',
  createdAt: at('2026-12-01'),
  tier: 'free',
  invited: 0,
  checkins: [],
  activeDays: [],
  lastSeen: null,
  events: [],
  partners: [],
  sentPending: 0,
  receivedPending: 0,
  ...over,
});

const ci = (date: string, over: Partial<AgentUser['checkins'][number]> = {}) => ({
  date,
  items: [{ title: 'IELTS reading', minutes: 30 }],
  proofType: 'photo',
  mood: 'good',
  verified: false,
  ...over,
});

describe('summarize', () => {
  it('counts a streak that ends yesterday, minutes and proof share', () => {
    const s = summarize(
      user({ checkins: [ci('2026-12-13'), ci('2026-12-14'), ci('2026-12-15', { proofType: 'none' })], growth: { area: 'ielts' }, partners: ['Vali'] }),
      NOW
    );
    expect(s.streak).toBe(3);
    expect(s.checkins7).toBe(3);
    expect(s.minutes7).toBe(90);
    expect(s.proofShare).toBeCloseTo(2 / 3);
    expect(s.status).toBe('active');
    expect(s.insights).toContain('💪 Odat shakllanmoqda: 7 kunda 3+ check-in.');
  });

  it('sees someone who never came back after signing up', () => {
    const s = summarize(user({ createdAt: at('2026-12-08') }), NOW);
    expect(s.status).toBe('gone');
    expect(s.insights[0]).toBe('🚪 Ro‘yxatdan o‘tgan kunidan keyin qaytmagan.');
    expect(s.insights).toContain('🧭 Maqsad tanlamagan: boshlang‘ich sozlashda to‘xtagan.');
  });

  it('marks people as new, fading and gone by their last activity', () => {
    expect(summarize(user({ createdAt: at('2026-12-15') }), NOW).status).toBe('new');
    const fading = summarize(user({ activeDays: ['2026-12-01', '2026-12-12'] }), NOW);
    expect(fading.status).toBe('fading');
    expect(fading.daysSilent).toBe(4);
    expect(fading.insights[0]).toContain('4 kundan beri kirmagan');
    expect(summarize(user({ lastSeen: at('2026-12-16') }), NOW).status).toBe('active');
  });

  it('notices a partner without check-ins, unanswered requests and hard days', () => {
    const s = summarize(
      user({
        growth: { area: 'coding', plannedWeekdays: [0, 1, 2, 3, 4] },
        partners: ['Vali'],
        receivedPending: 2,
        lastSeen: at('2026-12-16'),
        checkins: [ci('2026-12-02', { mood: 'hard' }), ci('2026-12-03', { mood: 'hard' }), ci('2026-12-04', { mood: 'hard' })],
      }),
      NOW
    );
    expect(s.insights).toContain('🔕 Sherigi bor, lekin 7 kunda check-in qilmagan.');
    expect(s.insights).toContain('📨 Unga kelgan 2 ta sherik so‘roviga javob bermagan.');
    expect(s.insights).toContain('📉 Rejada haftasiga 5 kun, amalda 0 ta check-in.');
    expect(s.insights.some((i) => i.startsWith('😣'))).toBe(true);
  });

  it('ignores check-ins dated in the future', () => {
    expect(summarize(user({ checkins: [ci('2026-12-20')] }), NOW).checkinsTotal).toBe(0);
  });
});

describe('messages', () => {
  it('shows task titles only when content is allowed, and escapes them', () => {
    const c = ci('2026-12-16', { items: [{ title: '<b>secret</b>', minutes: 10 }] });
    expect(checkinMessage('Ali', c, false, false)).not.toContain('secret');
    expect(checkinMessage('Ali', c, false, true)).toContain('&lt;b&gt;secret&lt;/b&gt;');
    const s = summarize(user({ checkins: [c] }), NOW);
    expect(userCard(s, false)).not.toContain('secret');
    expect(userCard(s, true)).toContain('secret');
  });

  it('announces a new person with their goal and the new total', () => {
    const text = joinMessage(user({ uid: 'tg_1', name: 'Ali <3', location: 'Samarqand', growth: { area: 'ielts', levelFrom: '5.5', levelTo: '7' } }), 13);
    expect(text).toContain('Ali &lt;3');
    expect(text).toContain('Telegram orqali · Samarqand');
    expect(text).toContain('IELTS (5.5 → 7)');
    expect(text).toContain('<b>13</b>');
  });

  it('lists people in pages with a button each', () => {
    const list = sortForList(
      Array.from({ length: 20 }, (_, i) => summarize(user({ uid: `u${i}`, name: `Kishi ${i}`, lastSeen: at('2026-12-16') - i * 86_400_000 }), NOW))
    );
    const first = listMessage(list, 0);
    expect(first.text).toContain('Foydalanuvchilar</b>: 20');
    expect(first.text).toContain('Sahifa 1/2');
    expect(first.buttons.flat().filter((b) => b.data.startsWith('u:'))).toHaveLength(15);
    expect(first.buttons.at(-1)).toEqual([{ text: 'Keyingi ➡️', data: 'p:1' }]);
    expect(listMessage(list, 1).buttons.flat().filter((b) => b.data.startsWith('u:'))).toHaveLength(5);
  });

  it('groups who needs attention', () => {
    const list = [
      summarize(user({ uid: 'a', name: 'Yangi', createdAt: at('2026-12-16') }), NOW),
      summarize(user({ uid: 'b', name: 'Faol', growth: { area: 'sport' }, partners: ['X'], checkins: [ci('2026-12-14'), ci('2026-12-15'), ci('2026-12-16')] }), NOW),
      summarize(user({ uid: 'c', name: 'Jim', growth: { area: 'sport' }, activeDays: ['2026-12-05', '2026-12-10'] }), NOW),
      summarize(user({ uid: 'd', name: 'Ketgan', createdAt: at('2026-12-08') }), NOW),
    ];
    const text = analysisMessage(list, NOW);
    expect(text).toMatch(/Yangi qo‘shilganlar<\/b> \(1\): Yangi/);
    expect(text).toMatch(/Eng faollar<\/b> \(1\): Faol/);
    expect(text).toMatch(/Sustlashayotganlar<\/b> \(1\): Jim/);
    expect(text).toMatch(/Qaytmaganlar<\/b> \(1\): Ketgan/);
  });
});
