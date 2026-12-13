import React, { useState } from 'react';
import { Bookmark, ChevronRight, Clock, Edit3, FileText, Heart, MapPin, MessageCircle, Monitor, Send, Share2, ShieldAlert, Trash2, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { GoalPost } from '../../types';
import { goalCategories } from '../../services/initialData';
import { timeAgo } from '../../services/format';
import { Avatar } from '../ui';

/** The person's own photo, or their letter: the stock photo saved for people without one is skipped. */
const Photo: React.FC<{ name: string; seed: string; src?: string; size: number }> = ({ name, seed, src, size }) =>
  src && !src.includes('unsplash') ? (
    <img src={src} alt="" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <Avatar name={name} seed={seed} size={size} />
  );

const SectionTitle: React.FC<{ children: React.ReactNode; side?: React.ReactNode }> = ({ children, side }) => (
  <div className="flex items-baseline justify-between gap-3">
    <h4 className="text-[18px] font-extrabold tracking-tight">{children}</h4>
    {side && <span className="text-[15px] font-semibold text-muted tabular">{side}</span>}
  </div>
);

/** Goal, members and comments of one post. The main action stays at the bottom of the screen. */
export const GoalPostDetailSheet: React.FC<{ post: GoalPost }> = ({ post }) => {
  const {
    t,
    language,
    user,
    people,
    savedPostIds,
    toggleSaveGoalPost,
    toggleLikeGoalPost,
    shareGoalPost,
    addGoalPostComment,
    requestJoinGoalPost,
    cancelGoalJoinRequest,
    acceptGoalJoinRequest,
    rejectGoalJoinRequest,
    leaveGoalPost,
    openGoalGroupChat,
    deleteGoalPost,
    setEditingGoalPost,
    setCurrentScreen,
    closeModal,
  } = useApp();
  const [comment, setComment] = useState('');

  const isMe = (id?: string) => Boolean(id && (id === user.id || id === user.uid));
  // Posts from before server sync carry a ready text ("Bugun") instead of a date.
  const when = (createdAt: string) => timeAgo(createdAt, language) || createdAt;

  const memberIds = Array.from(new Set([post.authorId, ...(post.memberIds || [])]));
  const members = memberIds.map((id) => {
    const mine = isMe(id);
    const owner = id === post.authorId;
    const meta = post.members?.find((m) => m.id === id);
    const peer = people.find((p) => p.id === id);
    return {
      id,
      mine,
      owner,
      name: (mine ? user.name : meta?.name || (owner && post.authorName) || peer?.name) || 'Grow Mate User',
      avatar: mine ? user.avatar : meta?.avatar || (owner ? post.authorAvatar : undefined) || peer?.avatar,
    };
  });
  const author = members[0];
  const requests = post.pendingRequests || [];
  const comments = post.comments || [];
  const spotsLeft = Math.max(0, post.peopleNeeded - members.length);
  const isAuthor = isMe(post.authorId);
  const isMember = members.some((m) => m.mine);
  const isPending = requests.some((r) => isMe(r.userId));
  const isLiked = Boolean(post.likedByIds?.includes(user.id));
  const isSaved = savedPostIds.includes(post.id);

  const category = goalCategories.find((c) => c.id === post.categoryId);
  const subcategory = category?.subcategories.find((s) => s.id === post.subcategoryId);
  const topic = subcategory?.label[language] || category?.label[language] || post.categoryId;

  const place =
    post.format === 'online'
      ? t('Onlayn', 'Онлайн', 'Online')
      : post.format === 'hybrid'
      ? `${post.location} · ${t('aralash', 'гибрид', 'hybrid')}`
      : post.location;

  const sendComment = () => {
    if (!comment.trim()) return;
    addGoalPostComment(post.id, comment);
    setComment('');
  };

  const tool = 'h-11 flex-1 min-w-0 rounded-full text-[15px] font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform';

  return (
    // Negative margin: the bottom bar covers the sheet's own bottom padding.
    <div className="-mb-[max(20px,env(safe-area-inset-bottom))]">
      <div className="pt-2 space-y-7 pb-6">
        <section>
          {topic && (
            <span className="h-7 px-3 rounded-full bg-accent-soft text-accent text-[13px] font-bold inline-flex items-center">{topic}</span>
          )}
          <h3 className="mt-2.5 text-[26px] leading-tight font-extrabold tracking-tight break-words">{post.title}</h3>
          <div className="mt-4 flex items-center gap-3">
            <Photo name={author.name} seed={author.id} src={author.avatar} size={44} />
            <div className="min-w-0">
              <p className="text-[16px] font-bold leading-tight truncate">{author.mine ? t('Sizning e’loningiz', 'Ваше объявление', 'Your post') : author.name}</p>
              <p className="mt-0.5 text-[14px] text-muted">{when(post.createdAt)}</p>
            </div>
          </div>
          {post.description && <p className="mt-4 text-[16px] leading-relaxed whitespace-pre-line break-words">{post.description}</p>}
          <div className="mt-4 flex items-center gap-x-5 gap-y-2 flex-wrap text-[15px] font-semibold text-muted">
            <span className="inline-flex items-center gap-1.5">
              {post.format === 'online' ? <Monitor size={17} /> : <MapPin size={17} />} {place}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock size={17} /> {post.durationDays} {t('kun', 'дней', 'days')}
            </span>
          </div>
          <div className="mt-5 flex gap-2">
            <button
              type="button"
              onClick={() => toggleLikeGoalPost(post.id)}
              aria-pressed={isLiked}
              aria-label={t('Yoqdi', 'Нравится', 'Like')}
              className={`${tool} ${isLiked ? 'bg-coral-soft text-coral' : 'bg-surface-2 text-ink'}`}
            >
              <Heart size={18} className={isLiked ? 'fill-current' : ''} />
              <span className="tabular">{post.likedByIds?.length || 0}</span>
            </button>
            <button
              type="button"
              onClick={() => toggleSaveGoalPost(post.id)}
              aria-pressed={isSaved}
              aria-label={t('Saqlash', 'Сохранить', 'Save')}
              className={`${tool} ${isSaved ? 'bg-accent-soft text-accent' : 'bg-surface-2 text-ink'}`}
            >
              <Bookmark size={18} className={isSaved ? 'fill-current' : ''} />
            </button>
            <button
              type="button"
              onClick={() => shareGoalPost(post.id)}
              aria-label={t('Ulashish', 'Поделиться', 'Share')}
              className={`${tool} bg-surface-2 text-ink`}
            >
              <Share2 size={18} />
            </button>
          </div>
        </section>

        {isAuthor && requests.length > 0 && (
          <section className="p-4 rounded-[22px] bg-amber-soft">
            <SectionTitle side={requests.length}>{t('Qo‘shilish so‘rovlari', 'Запросы на вступление', 'Join requests')}</SectionTitle>
            <ul className="mt-3 space-y-4">
              {requests.map((r) => (
                <li key={r.userId}>
                  <div className="flex items-center gap-3">
                    <Photo name={r.userName} seed={r.userId} src={r.userAvatar} size={44} />
                    <div className="min-w-0">
                      <p className="text-[16px] font-bold leading-tight truncate">
                        {r.userName}
                        {r.userAge ? `, ${r.userAge}` : ''}
                      </p>
                      {r.userLocation && <p className="mt-0.5 text-[14px] text-muted truncate">{r.userLocation}</p>}
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => acceptGoalJoinRequest(post.id, r.userId)} className={`${tool} bg-invert text-invert-ink`}>
                      {t('Qabul qilish', 'Принять', 'Accept')}
                    </button>
                    <button type="button" onClick={() => rejectGoalJoinRequest(post.id, r.userId)} className={`${tool} bg-surface text-ink`}>
                      {t('Rad etish', 'Отклонить', 'Decline')}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <SectionTitle side={`${members.length}/${post.peopleNeeded}`}>{t('A’zolar', 'Участники', 'Members')}</SectionTitle>
          <ul className="mt-3 space-y-3">
            {members.map((m) => (
              <li key={m.id} className="flex items-center gap-3">
                <Photo name={m.name} seed={m.id} src={m.avatar} size={40} />
                <p className="flex-1 min-w-0 text-[16px] font-semibold truncate">
                  {m.name}
                  {m.mine && <span className="text-muted"> ({t('siz', 'вы', 'you')})</span>}
                </p>
                {m.owner && <span className="text-[14px] font-semibold text-muted">{t('Muallif', 'Автор', 'Author')}</span>}
              </li>
            ))}
            {spotsLeft > 0 && (
              <li className="flex items-center gap-3 text-muted">
                <span className="w-10 h-10 shrink-0 rounded-full border border-dashed border-line-strong flex items-center justify-center">
                  <Users size={17} />
                </span>
                <span className="text-[15px] font-semibold">
                  {t(`Yana ${spotsLeft} ta bo‘sh joy bor`, `Свободных мест: ${spotsLeft}`, `Spots left: ${spotsLeft}`)}
                </span>
              </li>
            )}
          </ul>
        </section>

        <section>
          <SectionTitle side={comments.length || undefined}>{t('Izohlar', 'Комментарии', 'Comments')}</SectionTitle>
          {comments.length > 0 ? (
            <ul className="mt-3 space-y-4">
              {comments.map((c) => (
                <li key={c.id} className="flex items-start gap-3">
                  <Avatar name={c.authorName} seed={c.authorId} size={36} />
                  <div className="flex-1 min-w-0">
                    <p className="flex items-baseline gap-2">
                      <span className="text-[15px] font-bold truncate">{c.authorName}</span>
                      <span className="shrink-0 text-[13px] text-muted">{when(c.createdAt)}</span>
                    </p>
                    <p className="mt-0.5 text-[15px] leading-snug break-words">{c.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-[15px] text-muted">
              {t('Hali izoh yo‘q. Savolingiz bo‘lsa, shu yerda yozing.', 'Пока нет комментариев. Задайте вопрос здесь.', 'No comments yet. Ask your question here.')}
            </p>
          )}
          <div className="mt-4 flex gap-2">
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendComment()}
              placeholder={t('Izoh yozing…', 'Комментарий…', 'Write a comment…')}
              aria-label={t('Izoh', 'Комментарий', 'Comment')}
              className="flex-1 min-w-0 gm-input scroll-mb-28"
            />
            <button
              type="button"
              onClick={sendComment}
              disabled={!comment.trim()}
              aria-label={t('Yuborish', 'Отправить', 'Send')}
              className="w-14 h-14 shrink-0 rounded-full bg-invert text-invert-ink flex items-center justify-center disabled:opacity-40"
            >
              <Send size={20} />
            </button>
          </div>
        </section>

        {isAuthor && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingGoalPost(post);
                closeModal();
                setCurrentScreen('create');
              }}
              className={`${tool} bg-surface-2 text-ink`}
            >
              <Edit3 size={17} /> {t('Tahrirlash', 'Изменить', 'Edit')}
            </button>
            <button type="button" onClick={() => deleteGoalPost(post.id)} className={`${tool} bg-coral-soft text-coral`}>
              <Trash2 size={17} /> {t('O‘chirish', 'Удалить', 'Delete')}
            </button>
          </div>
        )}
        {isMember && !isAuthor && (
          <button type="button" onClick={() => leaveGoalPost(post.id)} className={`${tool} w-full bg-surface-2 text-coral`}>
            {t('Guruhdan chiqish', 'Выйти из группы', 'Leave the group')}
          </button>
        )}
      </div>

      <div className="sticky bottom-[calc(-1*max(20px,env(safe-area-inset-bottom)))] -mx-5 px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] bg-surface border-t border-line">
        {isMember ? (
          <button
            type="button"
            onClick={() => openGoalGroupChat(post.id)}
            className="w-full h-14 rounded-full gm-btn-primary text-[16px] flex items-center justify-center gap-2"
          >
            <MessageCircle size={20} /> {t('Guruh chatini ochish', 'Открыть чат группы', 'Open group chat')}
          </button>
        ) : isPending ? (
          <>
            <p className="mb-3 text-[15px] leading-snug text-muted text-center">
              {t('So‘rov yuborildi. Muallif qabul qilsa, guruh chati ochiladi.', 'Запрос отправлен. Чат группы откроется, когда автор его примет.', 'Request sent. The group chat opens once the author accepts.')}
            </p>
            <button type="button" onClick={() => cancelGoalJoinRequest(post.id)} className="w-full h-14 rounded-full gm-btn-secondary text-[16px]">
              {t('So‘rovni bekor qilish', 'Отменить запрос', 'Cancel request')}
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={spotsLeft === 0}
            onClick={() => requestJoinGoalPost(post.id)}
            className="w-full h-14 rounded-full gm-btn-primary text-[16px]"
          >
            {spotsLeft === 0
              ? t('Joylar to‘lgan', 'Мест нет', 'Group is full')
              : t('Qo‘shilish so‘rovi yuborish', 'Отправить запрос', 'Ask to join')}
          </button>
        )}
      </div>
    </div>
  );
};

/** The "…" menu of a post. */
export const GoalPostActionsSheet: React.FC<{ post: GoalPost }> = ({ post }) => {
  const { t, user, savedPostIds, openModal, closeModal, toggleSaveGoalPost, shareGoalPost, setEditingGoalPost, setCurrentScreen, deleteGoalPost, reportUser } =
    useApp();
  const isAuthor = post.authorId === user.id || post.authorId === user.uid;
  const isSaved = savedPostIds.includes(post.id);

  const row = (icon: React.ReactNode, label: string, run: () => void, kind: 'open' | 'do' | 'danger' = 'do') => (
    <button
      type="button"
      onClick={run}
      className={`w-full min-h-[56px] flex items-center gap-3.5 text-left text-[16px] font-semibold ${kind === 'danger' ? 'text-coral' : 'text-ink'}`}
    >
      {icon}
      <span className="flex-1 min-w-0">{label}</span>
      {kind === 'open' && <ChevronRight size={18} className="text-dim" />}
    </button>
  );

  return (
    <div>
      <p className="pb-2 text-[15px] text-muted line-clamp-2">{post.title}</p>
      <div className="divide-y divide-line">
        {row(<FileText size={20} />, t('Tafsilotlar va izohlar', 'Детали и комментарии', 'Details and comments'), () => openModal('goal-post-detail', post), 'open')}
        {row(
          <Bookmark size={20} className={isSaved ? 'fill-current' : ''} />,
          isSaved ? t('Saqlanganlardan olib tashlash', 'Убрать из сохранённых', 'Remove from saved') : t('Saqlab qo‘yish', 'Сохранить', 'Save'),
          () => {
            toggleSaveGoalPost(post.id);
            closeModal();
          }
        )}
        {row(<Share2 size={20} />, t('Havolani nusxalash', 'Скопировать ссылку', 'Copy link'), () => {
          shareGoalPost(post.id);
          closeModal();
        })}
        {isAuthor &&
          row(<Edit3 size={20} />, t('Tahrirlash', 'Изменить', 'Edit'), () => {
            setEditingGoalPost(post);
            closeModal();
            setCurrentScreen('create');
          })}
        {isAuthor
          ? row(<Trash2 size={20} />, t('O‘chirish', 'Удалить', 'Delete'), () => deleteGoalPost(post.id), 'danger')
          : row(
              <ShieldAlert size={20} />,
              t('Shikoyat qilish', 'Пожаловаться', 'Report'),
              () => reportUser(post.authorId, "Maqsad e'loni bo'yicha shikoyat", { type: 'goal_post', id: post.id }),
              'danger'
            )}
      </div>
    </div>
  );
};
