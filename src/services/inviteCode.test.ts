import { describe, expect, it } from 'vitest';
import { inviteUrl, newInviteCode, parseInviteCode, telegramShareUrl } from './inviteCode';

describe('invite codes', () => {
  it('survives the round trip through every kind of link', () => {
    for (let i = 0; i < 200; i++) {
      const code = newInviteCode();
      expect(code).toMatch(/^[A-HJKMNP-Z2-9]{8}$/);
      expect(parseInviteCode(inviteUrl(code))).toBe(code);
      expect(parseInviteCode(`growmate://invite/${code}`)).toBe(code);
    }
  });

  it('accepts a code typed by hand or pasted with the whole message', () => {
    expect(parseInviteCode(' abcd-2345 ')).toBe('ABCD2345');
    expect(parseInviteCode('Keling! https://growmate.website/i/?c=ABCD2345&utm=tg ok')).toBe('ABCD2345');
  });

  it('refuses anything else', () => {
    for (const bad of ['', 'ABCD234', 'ABCD23456', 'ABCD2340', '../../us', 'https://growmate.website/i/', 'https://growmate.website/i/?c=a/b']) {
      expect(parseInviteCode(bad)).toBe('');
    }
  });

  it('escapes the share text', () => {
    expect(telegramShareUrl('https://x.uz/?c=A', 'a & b')).toBe('https://t.me/share/url?url=https%3A%2F%2Fx.uz%2F%3Fc%3DA&text=a%20%26%20b');
  });
});
