import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Send,
  Paperclip,
  MessageSquare,
  UserPlus,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getGoalGroupThreadId } from '../services/firestoreSync';

function formatMessageTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export const ChatScreen: React.FC = () => {
  const {
    user,
    people,
    connectionStates,
    goalPosts,
    threadMessages,
    activeThreadId,
    setActiveThreadId,
    sendThreadMessage,
    navigateBack,
    setCurrentScreen,
    openModal,
    isCloudConnected,
    t,
  } = useApp();

  const [inputText, setInputText] = useState('');
  const myUid = user.uid || user.id;

  const isSameUser = (id?: string) =>
    Boolean(id && (id === user.id || (user.uid && id === user.uid)));

  // Only real accepted partners appear in chat (no random registered users / bots)
  const chatPartners = useMemo(
    () => people.filter((p) => connectionStates[p.id] === 'connected'),
    [people, connectionStates]
  );

  const joinedGroupPosts = useMemo(() => {
    return goalPosts.filter(
      (post) =>
        isSameUser(post.authorId) ||
        (post.memberIds || []).some((id) => isSameUser(id))
    );
  }, [goalPosts, user.id, user.uid]);

  useEffect(() => {
    if (!activeThreadId && joinedGroupPosts.length > 0) {
      setActiveThreadId(getGoalGroupThreadId(joinedGroupPosts[0].id));
    }
  }, [activeThreadId, joinedGroupPosts, setActiveThreadId]);

  const activeGroupPost = useMemo(() => {
    if (activeThreadId?.startsWith('post_group__')) {
      return (
        joinedGroupPosts.find(
          (post) => getGoalGroupThreadId(post.id) === activeThreadId
        ) || null
      );
    }
    return null;
  }, [activeThreadId, joinedGroupPosts]);

  const activePartner = activeGroupPost
    ? null
    : chatPartners.find((p) => p.id === activeThreadId) || null;

  const threadKey = activeGroupPost
    ? getGoalGroupThreadId(activeGroupPost.id)
    : activePartner?.id || 'general';
  const messages = threadMessages[threadKey] || [];

  const handleSend = () => {
    if (!inputText.trim()) return;
    sendThreadMessage(threadKey, inputText.trim());
    setInputText('');
  };

  return (
    <div className="h-full min-h-[calc(100vh-90px)] flex flex-col justify-between pt-3 max-w-md mx-auto">
      <div className="px-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={navigateBack}
            aria-label="Back"
            className="w-10 h-10 rounded-full ios-glass-button flex items-center justify-center shrink-0"
          >
            <ArrowLeft size={18} className="stroke-[2.2]" />
          </button>

          {activeGroupPost ? (
            <button
              type="button"
              onClick={() => openModal('goal-post-detail', activeGroupPost)}
              className="text-center flex-1 min-w-0 hover:opacity-80 transition-opacity"
            >
              <h2 className="text-[15px] font-bold text-[#111315] truncate flex items-center justify-center gap-1.5">
                <Users size={14} className="shrink-0 text-[#4778F5]" />
                <span className="truncate">{activeGroupPost.title}</span>
              </h2>
              <p className="text-[11px] font-semibold text-[#6B7280] truncate flex items-center justify-center gap-1.5">
                {isCloudConnected && (
                  <span className="inline-block w-2 h-2 rounded-full bg-[#10B981]" />
                )}
                <span>
                  {activeGroupPost.memberIds?.length || 1}/{activeGroupPost.peopleNeeded}{' '}
                  {t("a'zo • Guruh chati", 'участников • Групповой чат', 'members • Group chat')}
                </span>
              </p>
            </button>
          ) : (
            <div className="text-center flex-1 min-w-0">
              <h2 className="text-[15px] font-bold text-[#111315] truncate">
                {activePartner
                  ? activePartner.name
                  : t('1:1 Hamroh Chati', '1:1 Чат с партнером', '1:1 Partner Chat')}
              </h2>
              <p className="text-[11px] font-semibold text-[#6B7280] truncate flex items-center justify-center gap-1.5">
                {isCloudConnected && (
                  <span className="inline-block w-2 h-2 rounded-full bg-[#10B981]" />
                )}
                <span>
                  {activePartner
                    ? `${activePartner.location || 'Online'} • ${
                        isCloudConnected
                          ? t('Jonli chat', 'Онлайн чат', 'Live chat')
                          : t('Oflayn', 'Офлайн', 'Offline')
                      }`
                    : t('0 faol hamroh', '0 активных партнеров', '0 active partners')}
                </span>
              </p>
            </div>
          )}

          <div className="w-10" />
        </div>

        {/* Telegram-Style Goal Groups & 1:1 Online Users Switcher */}
        {(joinedGroupPosts.length > 0 || chatPartners.length > 0) && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {joinedGroupPosts.map((post) => {
              const roomId = getGoalGroupThreadId(post.id);
              const isSelected = activeGroupPost?.id === post.id;
              return (
                <button
                  key={roomId}
                  type="button"
                  onClick={() => setActiveThreadId(roomId)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5 transition-all ${
                    isSelected
                      ? 'bg-[#111315] text-white shadow-xs'
                      : 'bg-white/90 text-[#111315] border border-white'
                  }`}
                >
                  <Users size={12} className={isSelected ? 'text-[#10B981]' : 'text-[#4778F5]'} />
                  <span className="max-w-[115px] truncate">{post.title}</span>
                  <span className="opacity-70">({post.memberIds?.length || 1})</span>
                </button>
              );
            })}

            {chatPartners.slice(0, 12).map((p) => {
              const isSelected = !activeGroupPost && activePartner?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActiveThreadId(p.id)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5 transition-all ${
                    isSelected
                      ? 'bg-[#111315] text-white shadow-xs'
                      : 'bg-white/80 text-[#111315] border border-white'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                  <span className="max-w-[100px] truncate">{p.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="zenvest-bottom-sheet mt-3 px-6 pt-5 pb-4 flex-1 flex flex-col justify-between">
        <div className="flex-1 overflow-y-auto no-scrollbar space-y-3 pr-0.5 flex flex-col">
          {messages.length === 0 ? (
            <div className="my-auto p-6 rounded-3xl bg-[#F2F4F7]/70 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-white mx-auto flex items-center justify-center text-[#111315] shadow-2xs">
                <MessageSquare size={20} />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#111315]">
                  {t('Hozircha xabarlar yo‘q (0)', 'Сообщений пока нет (0)', 'No messages yet (0)')}
                </p>
                <p className="text-xs font-medium text-[#6B7280] max-w-[230px] mx-auto">
                  {activeGroupPost
                    ? t(
                        `«${activeGroupPost.title}» guruh chatiga birinchi xabarni yozing!`,
                        `Напишите первое сообщение в группу «${activeGroupPost.title}»!`,
                        `Send the first message to «${activeGroupPost.title}»!`
                      )
                    : activePartner
                    ? `${activePartner.name} ${t('ga birinchi xabarni yozing!', '— напишите первое сообщение!', '— send your first message!')}`
                    : t(
                        'Avval hamroh toping yoki maqsad e’loniga qo‘shiling.',
                        'Сначала найдите партнера или вступите в группу цели.',
                        'Match with a growth partner or join a goal group first.'
                      )}
                </p>
              </div>
              {!activeGroupPost && !activePartner && (
                <button
                  onClick={() => setCurrentScreen('discover')}
                  className="px-4 py-2 rounded-full bg-[#111315] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <UserPlus size={14} />
                  <span>{t('Hamroh Qidirishga O‘tish', 'Перейти к поиску партнера', 'Go to Matching Radar')}</span>
                </button>
              )}
            </div>
          ) : (
            messages.map((msg) => {
              if (msg.isSystem) {
                return (
                  <div
                    key={msg.id}
                    className="mx-auto px-3.5 py-1 rounded-full bg-[#F2F4F7] text-[11px] font-semibold text-[#6B7280] text-center max-w-[85%]"
                  >
                    {msg.text}
                  </div>
                );
              }

              const isMe = isSameUser(msg.authorId);
              const timeStr = formatMessageTime(msg.createdAt);

              if (activeGroupPost && !isMe) {
                const memberMeta = activeGroupPost.members?.find(
                  (m) => m.id === msg.authorId
                );
                const peerMeta = people.find((p) => p.id === msg.authorId);
                const senderName =
                  msg.authorName || memberMeta?.name || peerMeta?.name || 'Member';
                const senderAvatar =
                  msg.authorAvatar || memberMeta?.avatar || peerMeta?.avatar;
                const isGroupAuthor = msg.authorId === activeGroupPost.authorId;

                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-end gap-2 justify-start"
                  >
                    <div className="w-[30px] h-[30px] rounded-full bg-[#111315] text-white flex items-center justify-center text-[11px] font-bold shrink-0 overflow-hidden mb-0.5">
                      {senderAvatar ? (
                        <img
                          src={senderAvatar}
                          alt={senderName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{senderName.trim().charAt(0).toUpperCase()}</span>
                      )}
                    </div>

                    <div className="max-w-[78%] px-3.5 py-2.5 rounded-[20px] rounded-bl-md bg-[#F2F4F7] text-[#111315]">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-[11px] font-extrabold text-[#2563EB]">
                          {senderName}
                        </span>
                        {isGroupAuthor && (
                          <span className="px-1.5 py-0.5 rounded-full bg-amber-400/20 text-amber-800 text-[9px] font-extrabold">
                            {t('Muallif', 'Автор', 'Author')}
                          </span>
                        )}
                      </div>
                      <p className="text-[12.5px] font-medium leading-relaxed">{msg.text}</p>
                      {timeStr && (
                        <p className="text-[10px] text-[#9CA3AF] text-right mt-0.5">
                          {timeStr}
                        </p>
                      )}
                    </div>
                  </motion.div>
                );
              }

              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex items-end gap-2 ${
                    isMe ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[80%] px-4 py-3 rounded-[22px] text-[12px] font-medium leading-relaxed ${
                      isMe
                        ? 'bg-[#111315] text-white rounded-br-md shadow-sm'
                        : 'bg-[#F2F4F7] text-[#111315] rounded-bl-md'
                    }`}
                  >
                    <p>{msg.text}</p>
                    {timeStr && (
                      <p
                        className={`text-[10px] text-right mt-0.5 ${
                          isMe ? 'text-white/60' : 'text-[#9CA3AF]'
                        }`}
                      >
                        {timeStr}
                      </p>
                    )}
                  </div>
                </motion.div>
              );
            })
          )}
        </div>

        <div className="mt-3 rounded-full bg-[#F2F4F7] p-1.5 pl-4 flex items-center gap-2">
          <button
            onClick={() =>
              sendThreadMessage(
                threadKey,
                t('📎 Kunlik maqsad qaydi ulashildi', '📎 Отправлена заметка по цели', '📎 Shared daily goal note')
              )
            }
            aria-label="Attach file"
            className="text-[#6B7280] hover:text-[#111315]"
          >
            <Paperclip size={16} />
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSend();
            }}
            placeholder={t('Xabar yozing...', 'Напишите сообщение...', 'Write a message...')}
            className="flex-1 bg-transparent text-xs font-medium text-[#111315] placeholder:text-[#6B7280] focus:outline-none"
          />

          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={handleSend}
            aria-label="Send message"
            className="w-9 h-9 rounded-full bg-[#111315] text-white flex items-center justify-center shrink-0 shadow-xs"
          >
            <Send size={14} />
          </motion.button>
        </div>
      </div>
    </div>
  );
};
