import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Lightbulb, Dumbbell, BarChart3, MoreVertical, Plus, CheckCircle2, ChevronRight, Palette } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Project } from '../types';

export const ProjectsScreen: React.FC = () => {
  const { projects, openModal, showToast } = useApp();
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
    <div className="pb-24 px-4 pt-1 space-y-4 max-w-md mx-auto">
      {/* Segmented Filter: My Projects vs Shared */}
      <div className="bg-slate-100 p-1 rounded-2xl flex items-center justify-between">
        <button
          onClick={() => setTab('my')}
          className={`flex-1 py-1.5 text-xs font-bold rounded-xl transition-all ${
            tab === 'my'
              ? 'bg-emerald-500 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          My Projects
        </button>

        <button
          onClick={() => setTab('shared')}
          className={`flex-1 py-1.5 text-xs font-bold rounded-xl transition-all ${
            tab === 'shared'
              ? 'bg-emerald-500 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Shared
        </button>
      </div>

      {/* Projects List */}
      <div className="space-y-3">
        {filteredProjects.map((proj) => (
          <motion.div
            key={proj.id}
            whileTap={{ scale: 0.99 }}
            className="bg-white rounded-3xl p-4 border border-slate-100 shadow-soft-sm space-y-3"
          >
            {/* Top row */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center shrink-0">
                  {getProjectIcon(proj.icon)}
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 text-sm leading-tight">
                    {proj.title}
                  </h3>
                  <p className="text-[11px] text-slate-400 font-medium">
                    {proj.completedTasks}/{proj.totalTasks} tasks
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold text-slate-900">{proj.progress}%</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openModal('project-options', proj);
                  }}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-50 transition-colors"
                  aria-label="Options"
                >
                  <MoreVertical size={16} />
                </button>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-emerald-500 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${proj.progress}%` }}
                transition={{ duration: 0.8 }}
              />
            </div>
          </motion.div>
        ))}

        {filteredProjects.length === 0 && (
          <div className="bg-white rounded-3xl p-8 border border-dashed border-slate-200 text-center space-y-3">
            <p className="text-sm text-slate-500">No projects found in this category.</p>
            <button
              onClick={() => openModal('add-project')}
              className="text-xs font-bold text-emerald-600 bg-emerald-50 px-4 py-2 rounded-full hover:bg-emerald-100 transition-colors"
            >
              + Create Project
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
