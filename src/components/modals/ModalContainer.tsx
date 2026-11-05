import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, Plus, Calendar, Folder, Target, Bell, Sparkles, Trophy, Trash2, Heart, Award } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AchievementBadge, Project, Task } from '../../types';

export const ModalContainer: React.FC = () => {
  const {
    activeModal,
    closeModal,
    modalPayload,
    addTask,
    addProject,
    addCalendarEvent,
    user,
    updateUser,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    resetAllData,
    triggerConfetti,
    showToast,
    friends,
  } = useApp();

  // State for forms
  const [quickTab, setQuickTab] = useState<'task' | 'event' | 'project'>('task');

  // Task form state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDuration, setTaskDuration] = useState('30 min');
  const [taskCategory, setTaskCategory] = useState<'study' | 'work' | 'fitness' | 'growth'>('study');

  // Event form state
  const [eventTitle, setEventTitle] = useState(modalPayload?.title || '');
  const [eventDate, setEventDate] = useState('2026-11-01');
  const [eventTime, setEventTime] = useState('02:00 PM');
  const [eventDuration, setEventDuration] = useState('30 min');

  // Project form state
  const [projectTitle, setProjectTitle] = useState('');
  const [projectDesc, setProjectDesc] = useState('');
  const [projectIcon, setProjectIcon] = useState('book');

  // Profile form state
  const [editName, setEditName] = useState(user.name);
  const [editUsername, setEditUsername] = useState(user.username);
  const [editBio, setEditBio] = useState(user.bio);

  if (!activeModal) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/40 backdrop-blur-sm">
        {/* Backdrop click */}
        <div className="absolute inset-0" onClick={closeModal} />

        {/* Modal Window */}
        <motion.div
          initial={{ y: '100%', opacity: 0.5 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 280 }}
          className="relative w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl max-h-[90vh] overflow-y-auto no-scrollbar"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-base font-extrabold text-slate-900 tracking-tight capitalize">
              {activeModal.replace('-', ' ')}
            </h2>
            <button
              onClick={closeModal}
              className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {/* Quick Add Modal */}
          {activeModal === 'quick-add' && (
            <div className="py-3 space-y-4">
              {/* Segmented type switcher */}
              <div className="bg-slate-100 p-1 rounded-xl flex items-center justify-between text-xs font-bold">
                <button
                  onClick={() => setQuickTab('task')}
                  className={`flex-1 py-1.5 rounded-lg transition-all ${
                    quickTab === 'task' ? 'bg-emerald-500 text-white shadow-xs' : 'text-slate-600'
                  }`}
                >
                  New Task
                </button>
                <button
                  onClick={() => setQuickTab('event')}
                  className={`flex-1 py-1.5 rounded-lg transition-all ${
                    quickTab === 'event' ? 'bg-emerald-500 text-white shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Event
                </button>
                <button
                  onClick={() => setQuickTab('project')}
                  className={`flex-1 py-1.5 rounded-lg transition-all ${
                    quickTab === 'project' ? 'bg-emerald-500 text-white shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Project
                </button>
              </div>

              {quickTab === 'task' && (
                <div className="space-y-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 block mb-1">
                      Task Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Master 10 new words"
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 block mb-1">
                        Duration
                      </label>
                      <select
                        value={taskDuration}
                        onChange={(e) => setTaskDuration(e.target.value)}
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-200"
                      >
                        <option>15 min</option>
                        <option>30 min</option>
                        <option>45 min</option>
                        <option>60 min</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-500 block mb-1">
                        Category
                      </label>
                      <select
                        value={taskCategory}
                        onChange={(e) => setTaskCategory(e.target.value as any)}
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-200"
                      >
                        <option value="study">Study</option>
                        <option value="work">Work</option>
                        <option value="fitness">Fitness</option>
                        <option value="growth">Growth</option>
                      </select>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      if (!taskTitle.trim()) return;
                      addTask({
                        title: taskTitle,
                        duration: taskDuration,
                        category: taskCategory,
                        completed: false,
                        date: '2026-11-01',
                      });
                      setTaskTitle('');
                    }}
                    className="w-full mt-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs py-3 rounded-xl shadow-md shadow-emerald-500/20 transition-all"
                  >
                    Create Task
                  </button>
                </div>
              )}

              {quickTab === 'event' && (
                <div className="space-y-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 block mb-1">
                      Event Title
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. English Grammar Deep Dive"
                      value={eventTitle}
                      onChange={(e) => setEventTitle(e.target.value)}
                      className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 block mb-1">
                        Time
                      </label>
                      <input
                        type="text"
                        value={eventTime}
                        onChange={(e) => setEventTime(e.target.value)}
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 block mb-1">
                        Duration
                      </label>
                      <input
                        type="text"
                        value={eventDuration}
                        onChange={(e) => setEventDuration(e.target.value)}
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-200"
                      />
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      if (!eventTitle.trim()) return;
                      addCalendarEvent({
                        title: eventTitle,
                        date: eventDate,
                        time: eventTime,
                        duration: eventDuration,
                        category: 'Study',
                        completed: false,
                      });
                      setEventTitle('');
                    }}
                    className="w-full mt-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs py-3 rounded-xl shadow-md shadow-emerald-500/20 transition-all"
                  >
                    Add to Calendar
                  </button>
                </div>
              )}

              {quickTab === 'project' && (
                <div className="space-y-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 block mb-1">
                      Project Title
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Master Spanish"
                      value={projectTitle}
                      onChange={(e) => setProjectTitle(e.target.value)}
                      className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-500 block mb-1">
                      Goal Description
                    </label>
                    <textarea
                      placeholder="What is your main milestone?"
                      value={projectDesc}
                      onChange={(e) => setProjectDesc(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-200 h-16 resize-none"
                    />
                  </div>

                  <button
                    onClick={() => {
                      if (!projectTitle.trim()) return;
                      addProject({
                        title: projectTitle,
                        description: projectDesc || 'Active milestone goal',
                        icon: projectIcon,
                        color: '#22C55E',
                      });
                      setProjectTitle('');
                      setProjectDesc('');
                    }}
                    className="w-full mt-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs py-3 rounded-xl shadow-md shadow-emerald-500/20 transition-all"
                  >
                    Create Project
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Add Event Modal */}
          {activeModal === 'add-event' && (
            <div className="py-3 space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1">
                  Event Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. 30-min Study Routine"
                  value={eventTitle || modalPayload?.title || ''}
                  onChange={(e) => setEventTitle(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">Date</label>
                  <input
                    type="text"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 block mb-1">Time</label>
                  <input
                    type="text"
                    value={eventTime}
                    onChange={(e) => setEventTime(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <button
                onClick={() => {
                  const finalTitle = eventTitle || modalPayload?.title || 'Study Session';
                  addCalendarEvent({
                    title: finalTitle,
                    date: eventDate,
                    time: eventTime,
                    duration: modalPayload?.duration || '30 min',
                    category: modalPayload?.category || 'Study',
                    completed: false,
                  });
                }}
                className="w-full mt-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs py-3 rounded-xl shadow-md transition-all"
              >
                Confirm & Add Event
              </button>
            </div>
          )}

          {/* Add Project Modal */}
          {activeModal === 'add-project' && (
            <div className="py-3 space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1">
                  Project Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Learn Machine Learning"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-emerald-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1">
                  Description
                </label>
                <textarea
                  placeholder="Complete 10 modules and build 2 projects"
                  value={projectDesc}
                  onChange={(e) => setProjectDesc(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 h-20 resize-none"
                />
              </div>

              <button
                onClick={() => {
                  if (!projectTitle.trim()) return;
                  addProject({
                    title: projectTitle,
                    description: projectDesc || 'Milestone project',
                    icon: 'lightbulb',
                    color: '#22C55E',
                  });
                }}
                className="w-full mt-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs py-3 rounded-xl shadow-md transition-all"
              >
                Create Project
              </button>
            </div>
          )}

          {/* Notifications Modal */}
          {activeModal === 'notifications' && (
            <div className="py-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500">Recent Alerts</span>
                <button
                  onClick={markAllNotificationsRead}
                  className="text-xs font-semibold text-emerald-600 hover:underline"
                >
                  Mark all as read
                </button>
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto no-scrollbar">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => markNotificationRead(n.id)}
                    className={`p-3 rounded-2xl border text-xs cursor-pointer transition-all ${
                      n.read
                        ? 'bg-slate-50/70 border-slate-100 text-slate-500'
                        : 'bg-emerald-50/40 border-emerald-100 text-slate-800 font-medium'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold">{n.title}</span>
                      <span className="text-[10px] text-slate-400">{n.time}</span>
                    </div>
                    <p className="text-[11px] leading-relaxed">{n.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Badge Detail Modal */}
          {activeModal === 'badge-detail' && modalPayload && (
            <div className="py-4 text-center space-y-3">
              <div className="w-20 h-20 rounded-3xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto text-3xl shadow-soft-sm">
                <Trophy size={36} />
              </div>

              <div>
                <h3 className="text-lg font-extrabold text-slate-900">{modalPayload.title}</h3>
                <p className="text-xs font-bold text-emerald-600">{modalPayload.subtitle}</p>
              </div>

              <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                {modalPayload.description}
              </p>

              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs flex items-center justify-around">
                <div>
                  <span className="text-slate-400 block text-[10px]">Reward</span>
                  <span className="font-bold text-amber-500">+{modalPayload.xpReward} XP</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Status</span>
                  <span className="font-bold text-emerald-600">
                    {modalPayload.isUnlocked ? 'Unlocked ✅' : 'In Progress ⏳'}
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  triggerConfetti();
                  showToast('Momentum booster activated! 🎉');
                }}
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs py-3 rounded-xl shadow-md transition-all"
              >
                Celebrate Achievement 🎉
              </button>
            </div>
          )}

          {/* Edit Profile Modal */}
          {activeModal === 'edit-profile' && (
            <div className="py-3 space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1">Full Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1">Username</label>
                <input
                  type="text"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1">Bio</label>
                <textarea
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 h-16 resize-none"
                />
              </div>

              <button
                onClick={() => {
                  updateUser({
                    name: editName,
                    username: editUsername,
                    bio: editBio,
                  });
                  closeModal();
                }}
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs py-3 rounded-xl shadow-md transition-all"
              >
                Save Changes
              </button>
            </div>
          )}

          {/* Settings Modal */}
          {activeModal === 'settings' && (
            <div className="py-3 space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Sound & Haptics</h4>
                    <p className="text-[11px] text-slate-400">Feedback on completing tasks</p>
                  </div>
                  <span className="text-xs font-bold text-emerald-600">Enabled</span>
                </div>

                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Offline Storage</h4>
                    <p className="text-[11px] text-slate-400">Local persistent caching</p>
                  </div>
                  <span className="text-xs font-bold text-emerald-600">Active</span>
                </div>
              </div>

              <button
                onClick={resetAllData}
                className="w-full text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 p-3 rounded-2xl transition-colors flex items-center justify-center gap-1.5"
              >
                <Trash2 size={14} />
                <span>Reset to Reference Seed Data</span>
              </button>
            </div>
          )}

          {/* Pro Modal */}
          {activeModal === 'pro' && (
            <div className="py-4 text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-2xl shadow-md shadow-emerald-500/20">
                👑
              </div>

              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Grow Mate Pro</h3>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  Unlimited AI schedule suggestions, deep habit analytics, and exclusive community badges.
                </p>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-2xl text-xs text-emerald-800 font-semibold">
                ✨ Pro is unlocked for this demo session!
              </div>

              <button
                onClick={closeModal}
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs py-3 rounded-xl shadow-md transition-all"
              >
                Got It
              </button>
            </div>
          )}

          {/* Friends List Modal */}
          {activeModal === 'friends-list' && (
            <div className="py-3 space-y-2.5">
              {friends.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={f.avatar}
                      alt={f.name}
                      className="w-9 h-9 rounded-full object-cover"
                    />
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">{f.name}</h4>
                      <p className="text-[10px] text-slate-400">{f.status}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-orange-500">🔥 {f.streak}d</span>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
