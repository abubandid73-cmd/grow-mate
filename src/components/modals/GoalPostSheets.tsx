import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Bookmark, Edit3, Heart, MessageCircle, MoreHorizontal, Plus, Send, Share2, ShieldAlert, Trash2, LogOut, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { GoalPost } from '../../types';
import { timeAgo } from '../../services/format';
import { Photo, postLook, postMembers, postTopic } from '../goalpost/look';

const firstName = (name: string) => name.trim().split(/\s+/)[0];

/** A goal post, full screen: what the goal is, who is in, and one action. */
export const GoalPostDetailSheet: React.FC<{ post: GoalPost }> = ({ post }) => {
  const {
    t,
    language,
    user,
    people,
    savedPostIds,
    toggleSaveGoalPost,
    toggleLikeGoalPost,
    addGoalPostComment,
    requestJoinGoalPost,
    cancelGoalJoinRequest,
    acceptGoalJoinRequest,
    rejectGoalJoinRequest,
    openGoalGroupChat,
    closeModal,
  } = useApp();
  const [comment, setComment] = useState('');
  const [typing, setTyping] = useState(false);
  const [menu, setMenu] = useState(false);

  const isMe = (id?: string) => Boolean(id && (id === user.id || id === user.uid));
  // Posts from before server sync carry a ready text ("Bugun") instead of a date.
  const when = (createdAt: string) => timeAgo(createdAt, language) || createdAt;

  const members = postMembers(post, user, people);
  const author = members[0];
  const requests = post.pendingRequests || [];
  const comments = post.comments || [];
  const spotsLeft = Math.max(0, post.peopleNeeded - members.length);
  const isAuthor = isMe(post.authorId);
  const isMember = members.some((m) => m.mine);
  const isPending = requests.some((r) => isMe(r.userId));
  const canJoin = !isMember && !isPending && spotsLeft > 0;
  const isLiked = Boolean(post.likedByIds?.includes(user.id));
  const isSaved = savedPostIds.includes(post.id);
  const { icon: Icon, bg } = postLook(post);

  // Seats: one or two rows of five. What does not fit is counted in the last circle.
  const cells = Math.min(Math.max(members.length, post.peopleNeeded), members.length >= 5 ? 10 : 5);
  const overflow = Math.max(members.length, post.peopleNeeded) > cells;
  const shownMembers = members.slice(0, overflow ? cells - 1 : cells);
  const emptyCells = cells - shownMembers.length - (overflow ? 1 : 0);
  const hidden = Math.max(members.length, post.peopleNeeded) - (cells - 1);

  const sendComment = () => {
    if (!comment.trim()) return;
    addGoalPostComment(post.id, comment);
    setComment('');
  };

  const glass = 'w-11 h-11 rounded-full bg-black/25 text-white flex items-center justify-center active:scale-95 transition-transform';
  const facts = [
    { value: post.durationDays, label: t('kun', 'дней', 'days') },
    {
      value: post.format === 'online' ? t('Onlayn', 'Онлайн', 'Online') : post.location,
      label:
        post.format === 'online'
          ? t('istalgan joydan', 'из любого места', 'from anywhere')
          : post.format === 'hybrid'
          ? t('va onlayn', 'и онлайн', 'and online')
          : t('jonli uchrashuv', 'встречи вживую', 'in person'),
    },
  ];

  return (
    <div className="min-h-full flex flex-col">
      <header className="relative overflow-hidden px-5 pt-4 pb-6 text-white" style={{ background: bg }}>
        <Icon aria-hidden size={250} strokeWidth={1.1} className="absolute -right-14 top-6 text-white/[0.1] rotate-[-10deg]" />
        <div className="relative flex items-center gap-2">
          <button type="button" onClick={closeModal} aria-label={t('Yopish', 'Закрыть', 'Close')} className={`${glass} mr-auto`}>
            <X size={21} />
          </button>
          <button
            type="button"
            onClick={() => toggleSaveGoalPost(post.id)}
            aria-pressed={isSaved}
            aria-label={t('Saqlash', 'Сохранить', 'Save')}
            className={glass}
          >
            <Bookmark size={20} className={isSaved ? 'fill-current' : ''} />
          </button>
          <button
            type="button"
            onClick={() => setMenu(true)}
            aria-label={t('Boshqa amallar', 'Ещё', 'More')}
            className={glass}
          >
            <MoreHorizontal size={21} />
          </button>
        </div>

        <p className="relative mt-12 text-[15px] font-bold text-white/85">{postTopic(post, language)}</p>
        <h2 className="relative mt-1 text-[32px] leading-[1.1] font-extrabold tracking-tight break-words text-balance">{post.title}</h2>
        <div className="relative mt-5 flex items-center gap-3">
          <Photo name={author.name} seed={author.id} src={author.avatar} size={40} />
          <p className="min-w-0 text-[15px] leading-tight">
            <span className="block font-bold truncate">{author.mine ? t('Sizning e’loningiz', 'Ваше объявление', 'Your post') : author.name}</span>
            <span className="block mt-0.5 text-white/80">{when(post.createdAt)}</span>
          </p>
        </div>
        <dl className="relative mt-6 grid grid-cols-2 gap-2.5">
          {facts.map((f) => (
            <div key={f.label} className="min-w-0 rounded-[20px] bg-black/20 px-4 py-3.5 flex flex-col-reverse">
              <dt className="mt-0.5 text-[14px] text-white/80 leading-tight">{f.label}</dt>
              <dd className="text-[22px] leading-tight font-extrabold tracking-tight tabular truncate">{f.value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div className="flex-1 px-5 pt-7 pb-8 space-y-9">
        {isAuthor && requests.length > 0 && (
          <section>
            <h3 className="text-[20px] font-extrabold tracking-tight">
              {t('Sizga qo‘shilmoqchi', 'Хотят к вам', 'Want to join you')} <span className="text-amber tabular">{requests.length}</span>
            </h3>
            <ul className="mt-4 space-y-3">
              {requests.map((r) => (
                <li key={r.userId} className="p-4 rounded-[24px] bg-surface-2">
                  <div className="flex items-center gap-3">
                    <Photo name={r.userName} seed={r.userId} src={r.userAvatar} size={48} />
                    <div className="min-w-0">
                      <p className="text-[17px] font-bold leading-tight truncate">
                        {r.userName}
                        {r.userAge ? `, ${r.userAge}` : ''}
                      </p>
                      {r.userLocation && <p className="mt-0.5 text-[15px] text-muted truncate">{r.userLocation}</p>}
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => acceptGoalJoinRequest(post.id, r.userId)}
                      className="flex-1 h-12 rounded-full bg-invert text-invert-ink text-[15px] font-bold active:scale-95 transition-transform"
                    >
                      {t('Qabul qilish', 'Принять', 'Accept')}
                    </button>
                    <button
                      type="button"
                      onClick={() => rejectGoalJoinRequest(post.id, r.userId)}
                      className="h-12 px-5 rounded-full text-muted text-[15px] font-bold active:scale-95 transition-transform"
                    >
                      {t('Rad etish', 'Отклонить', 'Decline')}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h3 className="text-[20px] font-extrabold tracking-tight">
            {spotsLeft > 0
              ? t(`${spotsLeft} ta joy bo‘sh`, `Свободных мест: ${spotsLeft}`, `${spotsLeft} ${spotsLeft === 1 ? 'spot' : 'spots'} open`)
              : t('Guruh to‘ldi', 'Группа собрана', 'The group is full')}
          </h3>
          <ul className="mt-4 -mx-2 grid grid-cols-5 gap-x-1 gap-y-4 text-center">
            {shownMembers.map((m) => (
              <li key={m.id} className="min-w-0 flex flex-col items-center">
                <Photo name={m.name} seed={m.id} src={m.avatar} size={56} />
                <span className="mt-2 w-full text-[14px] font-semibold leading-tight truncate">{m.mine ? t('Siz', 'Вы', 'You') : firstName(m.name)}</span>
                {m.owner && <span className="text-[13px] text-muted leading-tight">{t('Muallif', 'Автор', 'Author')}</span>}
              </li>
            ))}
            {Array.from({ length: emptyCells }, (_, i) => (
              <li key={`empty-${i}`} className="flex flex-col items-center">
                {i === 0 && canJoin ? (
                  <button
                    type="button"
                    onClick={() => requestJoinGoalPost(post.id)}
                    aria-label={t('Shu joyni olish', 'Занять это место', 'Take this spot')}
                    className="w-14 h-14 rounded-full bg-accent-soft text-accent flex items-center justify-center active:scale-95 transition-transform"
                  >
                    <Plus size={24} strokeWidth={2.4} />
                  </button>
                ) : (
                  <span aria-hidden className="w-14 h-14 rounded-full bg-surface-2" />
                )}
                {i === 0 && canJoin && <span className="mt-2 text-[14px] font-semibold leading-tight text-accent">{t('Siz?', 'Вы?', 'You?')}</span>}
              </li>
            ))}
            {overflow && (
              <li className="flex flex-col items-center">
                <span className="w-14 h-14 rounded-full bg-surface-2 text-muted flex items-center justify-center text-[16px] font-bold tabular">+{hidden}</span>
              </li>
            )}
          </ul>
        </section>

        {post.description && (
          <section>
            <h3 className="text-[20px] font-extrabold tracking-tight">{t('Reja', 'План', 'The plan')}</h3>
            <p className="mt-2 text-[17px] leading-relaxed whitespace-pre-line break-words">{post.description}</p>
          </section>
        )}

        <section>
          <h3 className="text-[20px] font-extrabold tracking-tight">
            {t('Savol va izohlar', 'Вопросы и комментарии', 'Questions and comments')}
            {comments.length > 0 && <span className="text-muted tabular"> {comments.length}</span>}
          </h3>
          {comments.length > 0 && (
            <ul className="mt-4 space-y-3">
              {comments.map((c) => (
                <li key={c.id} className="flex items-end gap-2.5">
                  <Photo name={c.authorName} seed={c.authorId} src={members.find((m) => m.id === c.authorId)?.avatar} size={36} />
                  <div className="min-w-0 max-w-[85%] px-4 py-3 rounded-[22px] rounded-bl-[6px] bg-surface-2">
                    <p className="text-[14px] text-muted leading-tight">
                      <span className="font-bold text-ink">{isMe(c.authorId) ? t('Siz', 'Вы', 'You') : firstName(c.authorName)}</span> · {when(c.createdAt)}
                    </p>
                    <p className="mt-1 text-[16px] leading-snug break-words">{c.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 relative">
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendComment()}
              onFocus={() => setTyping(true)}
              onBlur={() => setTyping(false)}
              placeholder={
                isAuthor
                  ? t('Izoh yozing…', 'Комментарий…', 'Write a comment…')
                  : t(`${firstName(author.name)}dan so‘rang…`, `Спросите: ${firstName(author.name)}…`, `Ask ${firstName(author.name)}…`)
              }
              aria-label={t('Izoh', 'Комментарий', 'Comment')}
              className="w-full gm-input !pr-16 !rounded-full scroll-mb-28"
            />
            {comment.trim() && (
              <button
                type="button"
                // Keeps the keyboard open, so the button does not move away under the finger.
                onMouseDown={(e) => e.preventDefault()}
                onClick={sendComment}
                aria-label={t('Yuborish', 'Отправить', 'Send')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-invert text-invert-ink flex items-center justify-center"
              >
                <Send size={18} />
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Out of the way while the keyboard is open. */}
      <footer
        className={`${typing ? 'hidden' : 'flex'} sticky bottom-0 items-center gap-3 px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] bg-surface border-t border-line`}
      >
        <button
          type="button"
          onClick={() => toggleLikeGoalPost(post.id)}
          aria-pressed={isLiked}
          aria-label={t('Yoqdi', 'Нравится', 'Like')}
          className={`h-14 min-w-14 px-4 shrink-0 rounded-full flex items-center justify-center gap-1.5 text-[16px] font-bold active:scale-95 transition-transform ${
            isLiked ? 'bg-coral-soft text-coral' : 'bg-surface-2 text-ink'
          }`}
        >
          <Heart size={22} className={isLiked ? 'fill-current' : ''} />
          {(post.likedByIds?.length || 0) > 0 && <span className="tabular">{post.likedByIds?.length}</span>}
        </button>
        {isMember ? (
          <button
            type="button"
            onClick={() => openGoalGroupChat(post.id)}
            className="flex-1 h-14 rounded-full gm-btn-primary text-[17px] flex items-center justify-center gap-2"
          >
            <MessageCircle size={20} /> {t('Guruh chati', 'Чат группы', 'Group chat')}
          </button>
        ) : isPending ? (
          <button
            type="button"
            onClick={() => cancelGoalJoinRequest(post.id)}
            className="flex-1 min-w-0 h-14 rounded-full bg-surface-2 leading-tight active:scale-95 transition-transform"
          >
            <span className="block text-[16px] font-bold">{t('Javob kutilmoqda', 'Ждём ответа', 'Waiting for a reply')}</span>
            <span className="block text-[13px] text-muted">{t('Bekor qilish uchun bosing', 'Нажмите, чтобы отменить', 'Tap to cancel')}</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={spotsLeft === 0}
            onClick={() => requestJoinGoalPost(post.id)}
            className="flex-1 h-14 rounded-full gm-btn-primary text-[17px]"
          >
            {spotsLeft === 0 ? t('Joy qolmadi', 'Мест нет', 'No spots left') : t('Qo‘shilish', 'Вступить', 'Join')}
          </button>
        )}
      </footer>

      {menu && <PostMenu post={post} onClose={() => setMenu(false)} />}
    </div>
  );
};

/** The "…" menu, over the goal post window. */
const PostMenu: React.FC<{ post: GoalPost; onClose: () => void }> = ({ post, onClose }) => {
  const { t, user, shareGoalPost, setEditingGoalPost, setCurrentScreen, closeModal, deleteGoalPost, leaveGoalPost, reportUser } = useApp();
  const isMe = (id: string) => id === user.id || id === user.uid;
  const isAuthor = isMe(post.authorId);
  const isMember = !isAuthor && (post.memberIds || []).some(isMe);

  const row = (icon: React.ReactNode, label: string, run: () => void, danger = false) => (
    <button
      type="button"
      onClick={() => {
        onClose();
        run();
      }}
      className={`w-full h-[60px] px-5 flex items-center gap-4 text-left text-[17px] font-semibold active:bg-surface-2 ${danger ? 'text-coral' : 'text-ink'}`}
    >
      {icon} {label}
    </button>
  );

  // Outside the window: its slide-in transform would otherwise pin this menu to the scrolled content.
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center" role="dialog" aria-modal="true" aria-label={t('Boshqa amallar', 'Ещё', 'More')}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 bg-black/60" onClick={onClose} />
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', damping: 30, stiffness: 380 }}
        className="relative w-full max-w-[480px] px-3 pb-[max(12px,env(safe-area-inset-bottom))]"
      >
        <div className="rounded-[26px] bg-surface overflow-hidden divide-y divide-line">
          {row(<Share2 size={21} />, t('Havolani nusxalash', 'Скопировать ссылку', 'Copy link'), () => shareGoalPost(post.id))}
          {isAuthor &&
            row(<Edit3 size={21} />, t('Tahrirlash', 'Изменить', 'Edit'), () => {
              setEditingGoalPost(post);
              closeModal();
              setCurrentScreen('create');
            })}
          {isMember && row(<LogOut size={21} />, t('Guruhdan chiqish', 'Выйти из группы', 'Leave the group'), () => leaveGoalPost(post.id), true)}
          {isAuthor
            ? row(<Trash2 size={21} />, t('O‘chirish', 'Удалить', 'Delete'), () => deleteGoalPost(post.id), true)
            : row(
                <ShieldAlert size={21} />,
                t('Shikoyat qilish', 'Пожаловаться', 'Report'),
                () => reportUser(post.authorId, "Maqsad e'loni bo'yicha shikoyat", { type: 'goal_post', id: post.id }),
                true
              )}
        </div>
        <button type="button" onClick={onClose} className="mt-2.5 w-full h-14 rounded-[26px] bg-surface text-[17px] font-bold">
          {t('Yopish', 'Закрыть', 'Close')}
        </button>
      </motion.div>
    </div>,
    document.body
  );
};
