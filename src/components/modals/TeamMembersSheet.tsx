import React from 'react';
import { Check, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { regionLabel } from '../../services/regions';
import { Avatar } from '../ui';

/** Adds one's own partners to a club; strangers join by themselves from the list of clubs. */
export const TeamMembersSheet: React.FC<{ teamId: string }> = ({ teamId }) => {
  const { t, language, teams, partners, inviteTeamMember } = useApp();
  const team = teams.find((tm) => tm.id === teamId);
  if (!team) return null;

  return (
    <div className="pt-1 pb-2">
      <p className="text-[15px] text-muted tabular">
        {team.name} · {t('a’zolar', 'участников', 'members')} {team.memberIds.length}/{team.capacity}
      </p>
      {partners.length === 0 && (
        <p className="py-8 text-center text-[16px] text-muted">
          {t('Avval sherik toping, keyin uni klubga qo‘shasiz.', 'Сначала найдите партнёра, потом добавите его в клуб.', 'Find a partner first, then add them to the club.')}
        </p>
      )}
      <ul className="mt-4 space-y-2">
        {partners.map((p) => {
          const inside = team.memberIds.includes(p.id);
          return (
            <li key={p.id} className="p-3 rounded-[20px] bg-surface-2 flex items-center gap-3">
              <Avatar name={p.name} seed={p.id} size={48} />
              <div className="flex-1 min-w-0">
                <p className="text-[17px] font-bold truncate">{p.name}</p>
                <p className="text-[14px] text-muted truncate">{regionLabel(p.location, language)}</p>
              </div>
              {inside ? (
                <span className="px-2 flex items-center gap-1.5 text-[15px] font-bold text-accent">
                  <Check size={18} strokeWidth={3} /> {t("A'zo", 'В клубе', 'Member')}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => inviteTeamMember(team.id, p.id)}
                  className="h-11 px-4 rounded-full bg-invert text-invert-ink text-[15px] font-bold flex items-center gap-1.5"
                >
                  <Plus size={18} /> {t("Qo'shish", 'Добавить', 'Add')}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
