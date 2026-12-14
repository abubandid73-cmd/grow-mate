import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Users, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { regionLabel } from '../services/regions';

export const TeamsScreen: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const {
    teams,
    joinedTeamIds,
    toggleJoinTeam,
    setSelectedTeamId,
    setActiveThreadId,
    setCurrentScreen,
    openModal,
    t,
    language,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'Explore' | 'My groups'>('Explore');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTeams = teams.filter((team) => {
    if (activeTab === 'My groups' && !joinedTeamIds.includes(team.id)) {
      return false;
    }
    if (
      searchQuery.trim() &&
      !team.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !team.goal.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="pb-4 pt-2 px-5 space-y-3.5 max-w-md mx-auto">
      {!embedded && (
        <h1 className="text-[24px] font-extrabold text-[var(--ink)] tracking-tight leading-tight">
          {t('Guruhlar va klublar', 'Группы и клубы', 'Groups & clubs')}
        </h1>
      )}

      {/* Search + + New CTA */}
      <div className="flex items-center gap-2">
        <div className="gm-input flex-1 h-10 flex items-center gap-2 px-3.5">
          <Search size={15} className="text-[var(--dim)] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('Guruhlarni qidirish', 'Поиск групп', 'Search groups')}
            className="w-full bg-transparent text-[15px] font-medium text-[var(--ink)] placeholder:text-[var(--dim)] focus:outline-none"
          />
        </div>

        <button
          onClick={() => openModal('create-team')}
          aria-label={t('Guruh yaratish', 'Создать группу', 'Create group')}
          className="h-12 px-4 rounded-xl bg-invert text-invert-ink text-[15px] font-bold flex items-center gap-1 shrink-0 active:scale-95 transition-transform"
        >
          <Plus size={14} className="stroke-[2.5]" />
          <span>{t('Yangi', 'Создать', 'New')}</span>
        </button>
      </div>

      {/* Explore | My groups pills */}
      <div className="flex items-center gap-2">
        {(
          [
            { id: 'Explore', label: t('Barchasi', 'Обзор', 'Explore') },
            { id: 'My groups', label: t('Guruhlarim', 'Мои группы', 'My groups') },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-1.5 rounded-full text-[15px] font-bold transition-all ${
              activeTab === tab.id
                ? 'bg-invert text-invert-ink shadow-xs'
                : 'gm-bento-card text-[var(--ink)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <h2 className="text-[15px] font-extrabold text-[var(--ink)] pt-1">
        {t('O‘z davrangizni toping', 'Найдите свой круг', 'Find your circle')}
      </h2>

      {/* Clean Group Cards */}
      {filteredTeams.length === 0 ? (
        <div className="gm-bento-card p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] mx-auto flex items-center justify-center text-[var(--ink)]">
            <Users size={20} />
          </div>
          <p className="text-[15px] font-semibold text-[var(--muted)]">
            {activeTab === 'My groups'
              ? t('Hali guruhlarga qo‘shilmagansiz', 'Вы еще не вступили в группы', 'No joined groups yet')
              : t('Hali guruhlar yo‘q', 'Групп пока нет', 'No groups yet')}
          </p>
          <button
            onClick={() => openModal('create-team')}
            className="px-4 py-2 rounded-xl bg-invert text-invert-ink text-[15px] font-bold inline-flex items-center gap-1.5"
          >
            <Plus size={14} />
            <span>{t('Guruh yaratish', 'Создать группу', 'Create group')}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredTeams.map((club) => {
            const isJoined = joinedTeamIds.includes(club.id);
            return (
              <motion.div
                key={club.id}
                whileTap={{ scale: 0.99 }}
                onClick={() => {
                  setSelectedTeamId(club.id);
                  setActiveThreadId(club.id);
                  setCurrentScreen('chat');
                }}
                className="gm-bento-card p-3.5 flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-[var(--accent-soft)] flex items-center justify-center text-lg shrink-0">
                    {club.emoji}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--dim)]">
                      {regionLabel(club.location, language) || t('Guruh', 'Группа', 'Group')}
                    </p>
                    <p className="text-[14px] font-extrabold text-[var(--ink)] truncate">
                      {club.name}
                    </p>
                    <p className="text-[11px] font-medium text-[var(--muted)] truncate">
                      {club.goal || regionLabel(club.location, language)}
                    </p>
                  </div>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isJoined) {
                      setSelectedTeamId(club.id);
                  setActiveThreadId(club.id);
                      setCurrentScreen('chat');
                    } else {
                      toggleJoinTeam(club.id);
                    }
                  }}
                  className={`px-3.5 py-2 rounded-xl text-[11px] font-bold shrink-0 transition-all ${
                    isJoined
                      ? 'bg-[var(--accent-soft)] text-[var(--ink)]'
                      : 'bg-invert text-invert-ink'
                  }`}
                >
                  {isJoined
                    ? `${t('Chat', 'Чат', 'Chat')} ›`
                    : t('Qo‘shilish', 'Вступить', 'Join group')}
                </button>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};
