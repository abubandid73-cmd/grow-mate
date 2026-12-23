import { Express, Request, Response } from 'express';

/**
 * Public pages Google Play needs as URLs: the privacy policy and how to delete an account.
 * Contact address: SUPPORT_EMAIL if set, else DEFAULT_SUPPORT_EMAIL.
 */
const UPDATED = '2026-12-23';
const DEFAULT_SUPPORT_EMAIL = 'growmate.support@gmail.com';

function supportEmail(): string {
  return process.env.SUPPORT_EMAIL?.trim() || DEFAULT_SUPPORT_EMAIL;
}

function contactHtml(): string {
  const email = supportEmail();
  return email
    ? `<a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>`
    : 'ilova ichidagi Profil → Sozlamalar bo‘limi / the in-app Profile → Settings screen';
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

function page(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="uz">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} — Grow Mate</title>
<style>
  :root { color-scheme: light dark; }
  body { font: 16px/1.6 system-ui, -apple-system, sans-serif; max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 28px; line-height: 1.2; margin: 0 0 4px; }
  h2 { font-size: 19px; margin: 32px 0 8px; }
  .muted { opacity: .65; font-size: 14px; }
  hr { border: 0; border-top: 1px solid #8884; margin: 48px 0; }
  li { margin: 4px 0; }
</style>
</head>
<body>
${body}
</body>
</html>`;
}

function privacyHtml(): string {
  const contact = contactHtml();
  // With ADMIN_CONTENT=1 the Grow Mate team sees check-ins and proofs in its Telegram bot (server/adminAgent.ts).
  const team = process.env.ADMIN_CONTENT?.trim() === '1';
  const updated = UPDATED;
  return page(
    'Maxfiylik siyosati / Privacy Policy',
    `
<h1>Maxfiylik siyosati</h1>
<p class="muted">Grow Mate · Oxirgi yangilanish: ${updated}</p>

<h2>Qanday ma’lumot yig‘amiz</h2>
<ul>
  <li><b>Hisob:</b> Google yoki Telegram orqali kirganingizda ismingiz, Google/Telegram identifikatoringiz va (Google uchun) email manzilingiz.</li>
  <li><b>Profil:</b> o‘zingiz kiritgan yosh, shahar, rasm, bio, maqsadlar va qulay vaqt.</li>
  <li><b>Faollik:</b> kunlik check-in’lar, streak, ball, ishonch darajasi.</li>
  <li><b>Isbotlar:</b> check-in uchun yuborgan foto, skrinshot yoki ovozli yozuvingiz. Mikrofon faqat siz ovoz yozishni boshlaganingizda ishlatiladi.</li>
  <li><b>Rejalaringiz:</b> vazifalar, maqsadlar, AI reja va ilova sozlamalari. Ilovani qayta o‘rnatsangiz yoki boshqa telefondan kirsangiz, ular qaytib chiqishi uchun hisobingizda saqlanadi.</li>
  <li><b>Takliflar:</b> sizni kim taklif qilgani va nechta do‘stingiz qo‘shilgani (PRO va ULTRA shu asosda ochiladi).</li>
  <li><b>AI murabbiy:</b> bugun nechta xabar yozganingiz (kunlik limit uchun). Suhbatning o‘zi serverimizda saqlanmaydi.</li>
  <li><b>Muloqot:</b> chat xabarlari, maqsad e’lonlari, izohlar, jamoalar va sheriklik so‘rovlari.</li>
  <li><b>Bildirishnomalar:</b> ilova o‘zi yaratadigan o‘rnatish identifikatori, eslatma vaqti, til, vaqt mintaqasi va ilova oxirgi ochilgan vaqt.</li>
  <li><b>Ilovadan foydalanish:</b> qaysi asosiy amallar bajarilgani (masalan, ilova ochildi, check-in qilindi, sherik so‘rovi yuborildi), qachonligi, ilova versiyasi va tili. Bu faqat ilovani yaxshilash uchun, faqat bizning serverimizda saqlanadi va siz yozgan matnlarni o‘z ichiga olmaydi.</li>
  <li><b>Shikoyatlar:</b> boshqa foydalanuvchi ustidan yuborgan shikoyatingiz.</li>
</ul>
<p>Reklama identifikatori, joylashuv (GPS) yoki kontaktlaringizni yig‘maymiz.</p>

<h2>Nima uchun ishlatamiz</h2>
<ul>
  <li>Hisobingizni yuritish va sizga mos sherik topish.</li>
  <li>Check-in’larni sherigingiz bilan bo‘lishish va tasdiqlash.</li>
  <li>Chat va jamiyat funksiyalarini ishlatish.</li>
  <li>Bildirishnoma va kechki eslatma yuborish.</li>
  <li>Spam va suiiste’molning oldini olish, shikoyatlarni ko‘rib chiqish.</li>
</ul>
<p>Ma’lumotlaringizni sotmaymiz va reklama uchun uchinchi tomonga bermaymiz.</p>

<h2>Kim ko‘radi</h2>
<ul>
  <li><b>Hamma foydalanuvchilar:</b> profilingiz (ism, rasm, yosh, shahar, bio, maqsadlar, streak), maqsad e’lonlari, jamoalar va guruh chatlari.</li>
  <li><b>${team ? 'Tasdiqlangan sherigingiz va Grow Mate jamoasi' : 'Faqat tasdiqlangan sherigingiz'}:</b> check-in’laringiz va isbotlaringiz.${
    team
      ? ' Jamoa ularni ilova sifatini yaxshilash, sizga yordam berish va suiiste’molni to‘xtatish uchun Telegram’dagi xizmat botida ko‘radi; bu bot faqat jamoa adminlariga ochiq.'
      : ''
  }</li>
  <li><b>Faqat o‘zingiz:</b> vazifalaringiz, AI rejangiz va ilova sozlamalaringiz.</li>
  <li><b>Faqat ikki tomon:</b> shaxsiy (1:1) chat va sheriklik so‘rovlari.</li>
</ul>

<h2>Qayerda saqlanadi</h2>
<p>Ma’lumotlar Grow Mate’ning o‘z serverida saqlanadi. Server Webdock’da (Daniya, Yevropa Ittifoqi) ishlaydi va u yerda ma’lumotlarning kunlik zaxira nusxasi 14 kun saqlanadi. Zaxira nusxaning shifrlangan nusxasi Telegram orqali Grow Mate adminlariga ham yuboriladi. Ulanish HTTPS orqali shifrlangan.</p>

<h2>AI murabbiy</h2>
<p>AI murabbiy bilan suhbatda yozganlaringiz va maqsad profilingiz (soha, hozirgi va maqsad daraja, kunlik vaqt, kunlar soni, zaif tomon) javob va reja tuzish uchun Google Gemini AI xizmatiga yuboriladi. Ismingiz, ID, sherik bilan chatlaringiz, check-in va isbotlaringiz yuborilmaydi. Suhbat faqat telefoningizda saqlanadi; AI javobi ustidan shikoyat qilsangiz, faqat o‘sha javob matnining boshi bizga yuboriladi. Google bu so‘rovlarni o‘z xizmatlarini yaxshilash uchun ishlatishi mumkin, shuning uchun suhbatda shaxsiy ma’lumot yozmang.</p>

<h2>Qancha saqlanadi va o‘chirish</h2>
<p>Ma’lumotlar hisobingiz mavjud ekan saqlanadi. Hisobni o‘chirsangiz, profil, vazifalar, AI reja, check-in, isbot, sheriklik so‘rovlari, e’lonlar, jamoalar, shaxsiy chatlar va guruhlardagi xabarlaringiz darhol o‘chiriladi. Serverdagi zaxira nusxalarda ular yana 14 kungacha qolishi mumkin. Yuborgan yoki sizga tegishli shikoyatlar xavfsizlik maqsadida 12 oygacha saqlanishi mumkin. Qanday o‘chirish: <a href="/delete-account">/delete-account</a>.</p>

<h2>Bolalar</h2>
<p>Grow Mate 13 yoshdan kichiklar uchun mo‘ljallanmagan va ulardan ataylab ma’lumot yig‘maymiz.</p>

<h2>Bog‘lanish</h2>
<p>Savollar uchun: ${contact}. Siyosat o‘zgarsa, shu sahifada yangilanish sanasi o‘zgaradi.</p>

<hr>

<h1>Privacy Policy</h1>
<p class="muted">Grow Mate · Last updated: ${updated}</p>

<h2>What we collect</h2>
<ul>
  <li><b>Account:</b> your name, Google/Telegram ID and (for Google) email address when you sign in.</li>
  <li><b>Profile:</b> age, city, photo, bio, goals and availability that you enter.</li>
  <li><b>Activity:</b> daily check-ins, streaks, points and trust level.</li>
  <li><b>Proofs:</b> photos, screenshots or voice recordings you attach to a check-in. The microphone is used only while you record.</li>
  <li><b>Your plans:</b> tasks, goals, AI plan and app settings. They are kept in your account so they come back when you reinstall the app or use another phone.</li>
  <li><b>Invites:</b> who invited you and how many friends joined with your invite (this is how PRO and ULTRA are unlocked).</li>
  <li><b>AI coach:</b> how many messages you sent today (for the daily limit). Our server does not keep the chat itself.</li>
  <li><b>Communication:</b> chat messages, goal posts, comments, teams and partner requests.</li>
  <li><b>Notifications:</b> an install ID the app makes itself, reminder time, language, time zone and when the app was last opened.</li>
  <li><b>App usage:</b> which main actions happened (for example the app was opened, a check-in was made, a partner request was sent), when, and the app version and language. This is only to improve the app, is kept on our own server only and never includes what you wrote.</li>
  <li><b>Reports:</b> reports you file about other users.</li>
</ul>
<p>We do not collect advertising IDs, GPS location or your contacts.</p>

<h2>How we use it</h2>
<p>To run your account, match you with partners, share and verify check-ins with your partner, provide chat and community features, send notifications and evening reminders, and prevent spam and abuse. We do not sell your data or share it with third parties for advertising.</p>

<h2>Who can see it</h2>
<ul>
  <li><b>All users:</b> your profile (name, photo, age, city, bio, goals, streak), goal posts, teams and group chats.</li>
  <li><b>${team ? 'Your accepted partner and the Grow Mate team' : 'Only your accepted partner'}:</b> your check-ins and proofs.${
    team
      ? ' The team views them in its own Telegram service bot, open only to team admins, to improve the app, help you and stop abuse.'
      : ''
  }</li>
  <li><b>Only you:</b> your tasks, AI plan and app settings.</li>
  <li><b>Only the two people involved:</b> 1:1 chats and partner requests.</li>
</ul>

<h2>Where it is stored</h2>
<p>Data is stored on Grow Mate's own server. It runs at Webdock (Denmark, EU), which also keeps a daily backup copy of the data for 14 days. An encrypted copy of each backup is also sent to the Grow Mate admins through Telegram. Connections are encrypted with HTTPS.</p>

<h2>AI coach</h2>
<p>What you write in the AI coach chat and your goal profile (area, current and target level, minutes a day, number of days, weak spot) are sent to Google Gemini to answer you and write your plan. Your name, ID, partner chats, check-ins and proofs are not sent. The chat is kept only on your phone; if you report an AI answer, only the beginning of that answer is sent to us. Google may use these requests to improve its services, so do not write personal details in the chat.</p>

<h2>Retention and deletion</h2>
<p>We keep your data while your account exists. Deleting your account immediately removes your profile, tasks, AI plan, check-ins, proofs, partner requests, posts, teams, private chats and your messages in group chats. Copies in our server backups can remain for up to 14 more days. Reports filed by or about you may be kept for up to 12 months for safety. How to delete: <a href="/delete-account">/delete-account</a>.</p>

<h2>Children</h2>
<p>Grow Mate is not intended for children under 13, and we do not knowingly collect their data.</p>

<h2>Contact</h2>
<p>Questions: ${contact}. If this policy changes, the date above will change.</p>
`
  );
}

function deleteAccountHtml(): string {
  const email = supportEmail();
  const byEmail = email
    ? `<h2>Ilovaga kira olmasangiz</h2>
<p><a href="mailto:${escapeHtml(email)}?subject=Grow%20Mate%20hisobini%20o%27chirish">${escapeHtml(email)}</a> manziliga Google email yoki Telegram @username’ingizni yozing. Hisobingizni 30 kun ichida o‘chiramiz.</p>`
    : '';
  const byEmailEn = email
    ? `<h2>If you cannot open the app</h2>
<p>Email <a href="mailto:${escapeHtml(email)}?subject=Delete%20my%20Grow%20Mate%20account">${escapeHtml(email)}</a> with your Google email or Telegram @username. We delete the account within 30 days.</p>`
    : '';
  return page(
    'Hisobni o‘chirish / Delete account',
    `
<h1>Grow Mate hisobini o‘chirish</h1>
<h2>Ilova ichida</h2>
<ol>
  <li>Grow Mate’ni oching va hisobingizga kiring.</li>
  <li><b>Profil</b> → <b>Sozlamalar</b> → <b>Hisobni o‘chirish</b>.</li>
  <li>Tasdiqlang. Hisob va ma’lumotlar darhol o‘chiriladi.</li>
</ol>
${byEmail}
<h2>Nima o‘chiriladi</h2>
<p>Profil, vazifalar, AI reja, check-in’lar, foto va ovozli isbotlar, sheriklik so‘rovlari, maqsad e’lonlari, jamoalar, shaxsiy chatlar, guruhlardagi xabarlaringiz, boshqalarning e’lonlaridagi izoh va like’laringiz, kirish hisobi.</p>
<h2>Nima saqlanib qolishi mumkin</h2>
<p>Siz yuborgan yoki sizga tegishli shikoyatlar xavfsizlik maqsadida 12 oygacha.</p>

<hr>

<h1>Delete your Grow Mate account</h1>
<h2>In the app</h2>
<ol>
  <li>Open Grow Mate and sign in.</li>
  <li>Go to <b>Profile</b> → <b>Settings</b> → <b>Delete account</b>.</li>
  <li>Confirm. Your account and data are deleted immediately.</li>
</ol>
${byEmailEn}
<h2>What is deleted</h2>
<p>Your profile, tasks, AI plan, check-ins, photo and voice proofs, partner requests, goal posts, teams, private chats, your messages in group chats, your comments and likes on other posts, and your sign-in account.</p>
<h2>What may be kept</h2>
<p>Reports filed by or about you, for up to 12 months, for safety.</p>
<p class="muted"><a href="/privacy">Privacy Policy</a></p>
`
  );
}

export function registerLegalPages(app: Express) {
  app.get('/privacy', (_req: Request, res: Response) => {
    res.type('html').send(privacyHtml());
  });
  app.get('/delete-account', (_req: Request, res: Response) => {
    res.type('html').send(deleteAccountHtml());
  });
}
