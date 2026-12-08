import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Lightbulb, Dumbbell, BarChart3, MoreVertical, Plus, Palette } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ProjectsScreen: React.FC = () => {
  const { projects, updateProject, openModal } = useApp();
  const [tab, setTab] = useState<'my' | 'shared'>('my');

  const getProjectIcon = (icon: string) => {
    switch (icon) {
      case 'book':
        return <BookOpen size={20} className="text-emerald-600" />;
      case 'lightbulb':
        return <Lightbulb size={20} className="text-emerald-600" />;
      case 'dumbbell':
        return <Dumbbell size={20} className="text-emerald-600" />;
      case 'chart':
        return <BarChart3 size={20} className="text-emerald-600" />;
      default:
        return <Palette size={20} className="text-emerald-600" />;
    }
  };

  const filteredProjects = projects.filter((p) => (tab === 'shared' ? p.isShared : !p.isShared));

  return (
    <div className="pb-24 px-4 pt-1 space-y-3.5 max-w-md mx-auto">
      {/* iOS Segmented Filter: My Projects vs Shared */}
      <div className="ios-segmented-container flex items-center justify-between p-1">
        <button
          onClick={() => setTab('my')}
          className={`flex-1 py-1.5 text-xs font-bold rounded-full transition-all ${
            tab === 'my'
              ? 'ios-segmented-active text-slate-900'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          My Projects
        </button>

        <button
          onClick={() => setTab('shared')}
          className={`flex-1 py-1.5 text-xs font-bold rounded-full transition-all ${
            tab === 'shared'
              ? 'ios-segmented-active text-slate-900'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Shared
        </button>
      </div>

      {/* Projects List - Frosted Glass Cards */}
      <div className="space-y-3">
        {filteredProjects.map((proj) => (
          <motion.div
            key={proj.id}
            whileTap={{ scale: 0.98 }}
            onClick={() => openModal('project-options', proj)}
            className="ios-glass-card rounded-[28px] p-4.5 space-y-3 ios-glass-card-hover cursor-pointer"
          >
            {/* Top row */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center shrink-0">
                  {getProjectIcon(proj.icon)}
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 text-sm leading-tight">
                    {proj.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {proj.completedTasks}/{proj.totalTasks} tasks completed
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const nextCompleted = Math.min(proj.totalTasks, proj.completedTasks + 1);
                    const nextProgress = Math.round((nextCompleted / Math.max(1, proj.totalTasks)) * 100);
                    updateProject(proj.id, { completedTasks: nextCompleted, progress: nextProgress });
                  }}
                  className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 text-[10px] font-bold hover:bg-emerald-500/25"
                >
                  +1 Task
                </button>
                <span className="text-sm font-extrabold text-slate-900">{proj.progress}%</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openModal('project-options', proj);
                  }}
                  className="w-7 h-7 rounded-full ios-glass-subtle flex items-center justify-center text-slate-500 hover:text-slate-800 active:scale-95 transition-all"
                  aria-label="Options"
                >
                  <MoreVertical size={15} />
                </button>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2 bg-black/5 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-emerald-500 to-green-400 rounded-full shadow-xs"
                initial={{ width: 0 }}
                animate={{ width: `${proj.progress}%` }}
                transition={{ duration: 0.8 }}
              />
            </div>
          </motion.div>
        ))}

        {filteredProjects.length === 0 && (
          <div className="ios-glass-card rounded-[28px] p-8 text-center space-y-3 border-dashed">
            <p className="text-sm text-slate-500">No projects found in this category.</p>
            <button
              onClick={() => openModal('add-project')}
              className="text-xs font-bold text-emerald-700 bg-emerald-500/15 border border-emerald-500/25 px-4 py-2 rounded-full hover:bg-emerald-500/25 transition-colors"
            >
              + Create Project
            </button>
          </div>
        )}
      </div>

      {/* Create Project CTA */}
      <motion.button
        whileTap={{ scale: 0.96 }}
        onClick={() => openModal('add-project')}
        className="w-full bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 text-white font-bold text-sm py-3.5 rounded-full shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center gap-2"
      >
        <Plus size={18} className="stroke-[2.8]" />
        <span>Create New Project</span>
      </motion.button>
    </div>
  );
};
