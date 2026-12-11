import { describe, expect, it } from 'vitest';
import { buildSystemPrompt, geminiModels, parseChatRequest, parseCoachAnswer } from './aiPlan';

const chat = {
  messages: [
    { role: 'ai', text: 'Salom! Nimaga erishmoqchisiz?' },
    { role: 'user', text: 'IELTS 7 olmoqchiman, 3 oyda' },
  ],
  language: 'uz',
  profile: { areaLabel: 'IELTS', levelFrom: '5.5', levelTo: '7', minutesPerDay: 60, daysPerWeek: 5, weakArea: 'Writing' },
};

describe('parseChatRequest', () => {
  it('accepts a chat that ends with the user', () => {
    const req = parseChatRequest(chat)!;
    // The app's own greeting is dropped: Gemini wants the chat to open with the user.
    expect(req.messages).toEqual([{ role: 'user', text: 'IELTS 7 olmoqchiman, 3 oyda' }]);
    expect(req.profile?.areaLabel).toBe('IELTS');
    expect(req.language).toBe('uz');
  });

  it('refuses an empty chat or one that ends with the coach', () => {
    expect(parseChatRequest({ messages: [] })).toBeNull();
    expect(parseChatRequest({ messages: [{ role: 'ai', text: 'hi' }] })).toBeNull();
    expect(parseChatRequest(null)).toBeNull();
  });

  it('keeps only the latest turns and trims long text', () => {
    const many = Array.from({ length: 60 }, (_, i) => ({ role: i % 2 ? 'ai' : 'user', text: `m${i}` }));
    many.push({ role: 'user', text: 'x'.repeat(5000) });
    const req = parseChatRequest({ messages: many })!;
    expect(req.messages.length).toBeLessThanOrEqual(24);
    expect(req.messages[req.messages.length - 1].text).toHaveLength(1200);
  });

  it('drops out-of-range profile numbers and unknown languages', () => {
    const req = parseChatRequest({ ...chat, language: 'de', profile: { areaLabel: 'Sport', minutesPerDay: 9999 } })!;
    expect(req.language).toBe('uz');
    expect(req.profile?.minutesPerDay).toBeUndefined();
  });
});

describe('buildSystemPrompt', () => {
  it('tells the coach what the app knows and which language to use', () => {
    const prompt = buildSystemPrompt(parseChatRequest({ ...chat, language: 'ru' })!);
    expect(prompt).toContain('Level: 5.5 → 7');
    expect(prompt).toContain('Weak spot: Writing');
    expect(prompt).toContain('русский');
  });
});

describe('parseCoachAnswer', () => {
  const week = (n: number) => ({ title: `Hafta ${n}`, items: ['a', 'b', 'c'] });

  it('keeps a reply without a plan', () => {
    expect(parseCoachAnswer(JSON.stringify({ reply: 'Necha oy vaqtingiz bor?' }))).toEqual({ reply: 'Necha oy vaqtingiz bor?' });
  });

  it('keeps a well-formed plan', () => {
    const answer = parseCoachAnswer(JSON.stringify({ reply: 'Tayyor', plan: { title: 'IELTS 7', dailyMinutes: 60, weeks: [week(1), week(2)] } }));
    expect(answer?.plan).toEqual({ title: 'IELTS 7', dailyMinutes: 60, weeks: [week(1), week(2)] });
  });

  it('drops a broken plan but keeps the reply', () => {
    const answer = parseCoachAnswer(JSON.stringify({ reply: 'Tayyor', plan: { title: 'T', dailyMinutes: 60, weeks: [{ title: 'W', items: ['one'] }] } }));
    expect(answer).toEqual({ reply: 'Tayyor' });
  });

  it('caps items per week and fixes odd minutes', () => {
    const answer = parseCoachAnswer(
      JSON.stringify({ reply: 'ok', plan: { title: 'T', dailyMinutes: 5000, weeks: [{ title: 'W', items: ['1', '2', '3', '4', '5', '6'] }] } })
    );
    expect(answer?.plan?.weeks[0].items).toHaveLength(5);
    expect(answer?.plan?.dailyMinutes).toBe(60);
  });

  it('rejects broken or empty answers', () => {
    expect(parseCoachAnswer('not json')).toBeNull();
    expect(parseCoachAnswer(JSON.stringify({ reply: '' }))).toBeNull();
  });
});

describe('geminiModels', () => {
  it('reads a comma-separated list, best first', () => {
    expect(geminiModels(' a-model , b-model,, ')).toEqual(['a-model', 'b-model']);
  });

  it('falls back to the built-in chain', () => {
    expect(geminiModels('')).toEqual(geminiModels(undefined));
    expect(geminiModels(undefined).length).toBeGreaterThan(1);
  });
});
