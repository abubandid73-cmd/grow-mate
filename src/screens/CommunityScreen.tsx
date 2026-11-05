import React from 'react';
import { motion } from 'framer-motion';
import { Users, Plus, ArrowRight, Check, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CommunityIllustration } from '../components/common/CommunityIllustration';

export const CommunityScreen: React.FC = () => {
  const { communities, toggleJoinCommunity, friends, openModal, showToast } = useApp();

  return (
    <div className="pb-24 px-4 pt-1 space-y-4 max-w-md mx-auto">
      {/* Grow Together Hero Banner */}
      <div className="bg-gradient-to-b from-emerald-50/70 via-white to-white rounded-3xl p-5 border border-emerald-100/60 shadow-soft-sm text-center space-y-3">
        <CommunityIllustration className="my-1" />

        <div className="space-y-1">
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Grow Together</h2>
          <p className="text-xs text-slate-500 max-w-[260px] mx-auto leading-relaxed">
            Join a community of ambitious learners and achievers.
          </p>
        </div>

        <button
          onClick={() => {
            const firstUnjoined = communities.find((c) => !c.isJoined);
            if (firstUnjoined) {
              toggleJoinCommunity(firstUnjoined.id);
            } else {
              showToast("You've joined all trending communities! 🔥");
            }
          }}
          className="w-full bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white font-bold text-xs py-3 rounded-2xl shadow-md shadow-emerald-500/20 transition-all flex items-center justify-center gap-1.5"
        >
          <span>Join Community</span>
          <span>&rarr;</span>
        </button>
      </div>

      {/* Popular Communities Section */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-bold text-slate-900 text-sm">Popular Communities</h3>
          <button
            onClick={() => showToast('Displaying top ranked global communities!')}
            className="text-xs font-semibold text-slate-400 hover:text-emerald-600 flex items-center gap-0.5"
          >
            <span>View all</span>
            <span>&rarr;</span>
          </button>
        </div>

        {/* Community List Cards */}
        <div className="space-y-2.5">
          {communities.map((comm) => (
            <div
              key={comm.id}
              className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-soft-sm flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                {/* Avatar Stack */}
                <div className="flex -space-x-2 shrink-0">
                  {comm.avatars.slice(0, 3).map((av, idx) => (
                    <img
                      key={idx}
                      src={av}
                      alt="member"
                      className="w-8 h-8 rounded-full border-2 border-white object-cover shadow-xs"
                    />
                  ))}
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 text-xs">{comm.name}</h4>
                  <p className="text-[11px] text-slate-400">{comm.members}</p>
                </div>
              </div>

              {/* Join / Joined Button */}
              <button
                onClick={() => toggleJoinCommunity(comm.id)}
                className={`text-xs font-bold px-3.5 py-1.5 rounded-full transition-all active:scale-95 flex items-center gap-1 ${
                  comm.isJoined
                    ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm shadow-emerald-500/20'
                }`}
              >
                {comm.isJoined && <Check size={13} className="stroke-[3]" />}
                <span>{comm.isJoined ? 'Joined' : 'Join'}</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Your Friends Section */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-bold text-slate-900 text-sm">Your Friends</h3>
          <button
            onClick={() => openModal('friends-list')}
            className="text-xs font-semibold text-slate-400 hover:text-emerald-600 flex items-center gap-0.5"
          >
            <span>View all</span>
            <span>&rarr;</span>
          </button>
        </div>

        <div className="bg-white rounded-3xl p-3.5 border border-slate-100 shadow-soft-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex -space-x-2">
              {friends.map((friend) => (
                <img
                  key={friend.id}
                  src={friend.avatar}
                  alt={friend.name}
                  className="w-8 h-8 rounded-full border-2 border-white object-cover shadow-xs"
                />
              ))}
            </div>

            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full">
              +12
            </span>
          </div>

          <button
            onClick={() => openModal('friends-list')}
            className="text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl transition-all active:scale-95"
          >
            See Friends &rarr;
          </button>
        </div>
      </div>
    </div>
  );
};
