import { loadPhone } from './accountStorage';

/** For messages made outside React, where `t` from useApp is not available. */
export function say(uz: string, ru: string, en: string): string {
  const lang = loadPhone<string>('language', 'uz');
  return lang === 'ru' ? ru : lang === 'en' ? en : uz;
}

/** The server names its errors with a code; the text it sends along is only in Uzbek. */
export function serverError(code: unknown): string | undefined {
  switch (code) {
    case 'INVALID_CODE_FORMAT':
      return say('6 xonali tasdiqlash kodini kiriting.', 'Введите 6-значный код подтверждения.', 'Enter the 6-digit code.');
    case 'SESSION_EXPIRED':
    case 'SESSION_NOT_FOUND':
      return say("Tasdiqlash kodi muddati tugagan. Qaytadan kod so'rang.", 'Срок действия кода истёк. Запросите новый.', 'The code has expired. Ask for a new one.');
    case 'TOO_MANY_ATTEMPTS':
      return say('Urinishlar soni oshib ketdi. Qaytadan kirishni boshlang.', 'Слишком много попыток. Начните вход заново.', 'Too many attempts. Start signing in again.');
    case 'INCORRECT_CODE':
      return say("Kod noto'g'ri. Telegram bot yuborgan 6 xonali kodni tekshiring.", 'Неверный код. Проверьте 6 цифр от Telegram-бота.', 'Wrong code. Check the 6 digits the Telegram bot sent you.');
    case 'TELEGRAM_USER_UNKNOWN':
      return say('Telegram foydalanuvchisi aniqlanmadi. Qaytadan kirishni boshlang.', 'Не удалось определить пользователя Telegram. Начните вход заново.', 'Could not identify your Telegram account. Start signing in again.');
    case 'RATE_LIMITED':
      return say("Juda ko'p urinish. Birozdan keyin qayta urinib ko'ring.", 'Слишком много попыток. Попробуйте немного позже.', 'Too many tries. Please try again a little later.');
    case 'DELETE_FAILED':
      return say("Hisobni o'chirib bo'lmadi. Birozdan keyin qayta urinib ko'ring.", 'Не удалось удалить аккаунт. Попробуйте немного позже.', 'Could not delete the account. Please try again a little later.');
    case 'UNAUTHENTICATED':
    case 'INVALID_TOKEN':
      return say('Avval hisobingizga kiring.', 'Сначала войдите в аккаунт.', 'Sign in first.');
    case 'BOT_NOT_CONFIGURED':
    case 'TELEGRAM_API_UNREACHABLE':
    case 'AUTH_NOT_CONFIGURED':
      return say("Telegram orqali kirish hozir ishlamayapti. Birozdan keyin urinib ko'ring yoki Google orqali kiring.", 'Вход через Telegram сейчас не работает. Попробуйте позже или войдите через Google.', 'Telegram sign-in is not working right now. Try again later or use Google.');
    default:
      return undefined;
  }
}
