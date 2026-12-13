/** Invite codes: 8 characters, without the look-alikes 0/O and 1/I/L, as people may type them. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const LENGTH = 8;
export const SITE_URL = 'https://growmate.website';

export function newInviteCode(): string {
  const out: string[] = [];
  while (out.length < LENGTH) {
    for (const b of crypto.getRandomValues(new Uint8Array(16))) {
      // Bytes past the last full round would favour the first letters.
      if (b < 256 - (256 % ALPHABET.length) && out.length < LENGTH) out.push(ALPHABET[b % ALPHABET.length]);
    }
  }
  return out.join('');
}

export function inviteUrl(code: string): string {
  return `${SITE_URL}/i/?c=${code}`;
}

/** The code in an invite link, an app link, or typed by hand; '' when there is none. */
export function parseInviteCode(text: string): string {
  const raw = text.trim();
  const inLink = /[?&]c=([^&#\s]+)/.exec(raw) || /growmate:\/\/invite\/([^/?#\s]+)/i.exec(raw);
  const code = (inLink ? inLink[1] : raw).replace(/[\s-]/g, '').toUpperCase();
  return code.length === LENGTH && [...code].every((ch) => ALPHABET.includes(ch)) ? code : '';
}

export function telegramShareUrl(url: string, text: string): string {
  return `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
}
