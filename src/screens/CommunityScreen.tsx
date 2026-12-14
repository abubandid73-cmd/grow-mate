import React from 'react';
import { motion } from 'framer-motion';
import { Users, Plus, ArrowRight, Check, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CommunityIllustration } from '../components/common/CommunityIllustration';

export const CommunityScreen: React.FC = () => {
  const { t, communities, toggleJoinCommunity, friends, openModal, showToast } = useApp();

  return (
    <div className="pb-24 px-4 pt-1 space-y-3.5 max-w-md mx-auto">
      {/* Grow Together Hero Banner - Frosted Glass */}
      <div className="ios-glass-card rounded-[28px] p-5 text-center space-y-3 shadow-md">
        <CommunityIllustration className="my-1 drop-shadow-xs" />

        <div className="space-y-1">
          <h2 className="text-xl font-extrabold text-ink tracking-tight">Grow Together</h2>
          <p className="text-[15px] text-muted max-w-[260px] mx-auto leading-relaxed">
            Join a community of ambitious learners and flow achievers.
          </p>
        </div>

        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            const firstUnjoined = communities.find((c) => !c.isJoined);
            if (firstUnjoined) {
              toggleJoinCommunity(firstUnjoined.id);
            } else {
              showToast(t("Barcha hamjamiyatlarga qo'shilgansiz! 🔥", 'Вы уже во всех сообществах! 🔥', "You've joined all the communities! 🔥"));
            }
          }}
          className="w-full bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 active:scale-95 text-white font-bold text-[15px] py-3 rounded-2xl shadow-md shadow-emerald-500/25 transition-all flex items-center justify-center gap-1.5"
        >
          <span>Join Community</span>
          <span>&rarr;</span>
        </motion.button>
      </div>

      {/* Popular Communities Section */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-bold text-ink text-sm tracking-tight">Popular Communities</h3>
          <button
            onClick={() => showToast(t('Eng faol hamjamiyatlar ko‘rsatilmoqda', 'Показаны самые активные сообщества', 'Showing the most active communities'))}
            className="text-[15px] font-semibold text-muted hover:text-emerald-600 flex items-center gap-0.5"
          >
            <span>View all</span>
            <span>&rarr;</span>
          </button>
        </div>

        {/* Community List Cards - Frosted Glass */}
        <div className="space-y-2.5">
          {communities.map((comm) => (
            <div
              key={comm.id}
              className="ios-glass-card rounded-[22px] p-3.5 flex items-center justify-between gap-3 ios-glass-card-hover"
            >
              <div className="flex items-center gap-3">
                {/* Avatar Stack */}
                <div className="flex -space-x-2 shrink-0">
                  {comm.avatars.slice(0, 3).map((av, idx) => (
                    <img
                      key={idx}
                      src={av}
                      alt="member"
                      className="w-8 h-8 rounded-full border-2 border-line object-cover shadow-xs"
                    />
                  ))}
                </div>

                <div>
                  <h4 className="font-bold text-ink text-[15px]">{comm.name}</h4>
                  <p className="text-[11px] text-muted font-medium">{comm.members}</p>
                </div>
              </div>

              {/* Join / Joined Button */}
              <motion.button
                whileTap={{ scale: 0.92 }}
                onClick={() => toggleJoinCommunity(comm.id)}
                className={`text-[15px] font-bold px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1 ${
                  comm.isJoined
                    ? 'ios-glass-subtle text-ink hover:bg-surface'
                    : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-500/25'
                }`}
              >
                {comm.isJoined && <Check size={13} className="stroke-[3]" />}
                <span>{comm.isJoined ? 'Joined' : 'Join'}</span>
              </motion.button>
            </div>
          ))}
        </div>
      </div>

      {/* Your Friends Section */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-bold text-ink text-sm tracking-tight">Your Friends</h3>
          <button
            onClick={() => openModal('friends-list')}
            className="text-[15px] font-semibold text-muted hover:text-emerald-600 flex items-center gap-0.5"
          >
            <span>View all</span>
            <span>&rarr;</span>
          </button>
        </div>

        <div className="ios-glass-card rounded-[24px] p-3.5 flex items-center justify-between gap-3 ios-glass-card-hover">
          <div className="flex items-center gap-2">
            <div className="flex -space-x-2">
              {friends.map((friend) => (
                <img
                  key={friend.id}
                  src={friend.avatar}
                  alt={friend.name}
                  className="w-8 h-8 rounded-full border-2 border-line object-cover shadow-xs"
                />
              ))}
            </div>

            <span className="text-[15px] font-bold text-emerald-700 bg-emerald-500/15 border border-emerald-500/25 px-2 py-0.5 rounded-full">
              +12
            </span>
          </div>

          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={() => openModal('friends-list')}
            className="text-[15px] font-bold text-ink ios-glass-subtle px-3 py-1.5 rounded-full hover:bg-surface transition-all"
          >
            See Friends &rarr;
          </motion.button>
        </div>
      </div>
    </div>
  );
};
