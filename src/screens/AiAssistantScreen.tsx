import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Paperclip, ArrowUp, Send, Sparkles, Calendar, Lightbulb, BarChart2, BookOpen, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RobotAvatar } from '../components/common/RobotAvatar';

export const AiAssistantScreen: React.FC = () => {
  const {
    chatMessages,
    sendChatMessage,
    isAiTyping,
    setCurrentScreen,
    openModal,
    showToast,
  } = useApp();

  const [inputVal, setInputVal] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  const handleSend = () => {
    if (!inputVal.trim()) return;
    sendChatMessage(inputVal);
    setInputVal('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isAiTyping]);

  const quickActionCards = [
    {
      title: 'Plan My Day',
      subtitle: 'Create a smart daily plan',
      icon: <Calendar className="text-emerald-600" size={20} />,
      prompt: 'Help me plan my day with high focus blocks and study sessions.',
      bg: 'bg-emerald-50',
    },
    {
      title: 'Motivate Me',
      subtitle: 'Get personal advice',
      icon: <Lightbulb className="text-amber-500" size={20} />,
      prompt: 'Give me a powerful boost of motivation to keep my 7-day streak.',
      bg: 'bg-amber-50',
    },
    {
      title: 'Analyze Progress',
      subtitle: 'See your growth stats',
      icon: <BarChart2 className="text-blue-500" size={20} />,
      prompt: 'Can you analyze my weekly progress and give me growth insights?',
      bg: 'bg-blue-50',
    },
    {
      title: 'Study Help',
      subtitle: 'Learn anything faster',
      icon: <BookOpen className="text-purple-500" size={20} />,
      prompt: 'Teach me effective study routines to master English faster.',
      bg: 'bg-purple-50',
    },
  ];

  const suggestionPills = ['Plan my week', 'Improve focus', 'Study tips', 'Habit tips'];

  return (
    <div className="flex flex-col min-h-[calc(100vh-120px)] pb-24 px-4 pt-1 max-w-md mx-auto">
      {/* Hero Robot & Speech Bubble Section */}
      <div className="flex flex-col items-center pt-2 pb-3">
        <RobotAvatar className="w-40 h-40" />

        {/* Speech Bubble */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative mt-1 bg-white border border-emerald-100 rounded-2xl px-4 py-2.5 shadow-soft-sm max-w-[280px] text-center"
        >
          <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white border-t border-l border-emerald-100 rotate-45" />
          <p className="text-xs font-semibold text-slate-800 leading-relaxed">
            Hi! I'm your AI assistant. <br />
            <span className="text-emerald-600 font-bold">How can I help you today?</span>
          </p>
        </motion.div>
      </div>

      {/* 4 Quick Action Prompt Cards */}
      <div className="grid grid-cols-1 gap-2.5 my-3">
        {quickActionCards.map((card, idx) => (
          <motion.button
            key={idx}
            whileTap={{ scale: 0.98 }}
            onClick={() => sendChatMessage(card.prompt)}
            className="w-full bg-white rounded-2xl p-3 border border-slate-100 hover:border-emerald-200 shadow-soft-sm flex items-center justify-between transition-all group text-left"
          >
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl ${card.bg} flex items-center justify-center shrink-0`}>
                {card.icon}
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm group-hover:text-emerald-600 transition-colors">
                  {card.title}
                </h3>
                <p className="text-[11px] text-slate-400 font-medium">{card.subtitle}</p>
              </div>
            </div>
            <ChevronRight size={18} className="text-slate-300 group-hover:text-emerald-500 transition-colors" />
          </motion.button>
        ))}
      </div>

      {/* Quick Suggestions Chips */}
      <div className="my-2">
        <div className="flex items-center justify-between mb-2 px-1">
          <span className="text-xs font-bold text-slate-900">Quick Suggestions</span>
          <button
            onClick={() => showToast('Tap any chip to ask your AI instantly!')}
            className="text-[11px] font-semibold text-slate-400 hover:text-emerald-600"
          >
            View all &rarr;
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {suggestionPills.map((pill, idx) => (
            <button
              key={idx}
              onClick={() => sendChatMessage(pill)}
              className="shrink-0 text-xs font-semibold bg-white text-slate-700 hover:text-emerald-700 hover:border-emerald-300 border border-slate-200/80 px-3.5 py-1.5 rounded-full shadow-soft-sm transition-all active:scale-95 whitespace-nowrap"
            >
              {pill}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Messages Section */}
      {chatMessages.length > 1 && (
        <div className="space-y-3 my-3">
          <div className="h-px bg-slate-100 my-2" />
          {chatMessages.slice(1).map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-emerald-600 text-white font-medium rounded-br-sm shadow-sm'
                    : 'bg-white text-slate-800 border border-slate-100 rounded-bl-sm shadow-soft-sm'
                }`}
              >
                <p className="whitespace-pre-line">{msg.text}</p>
              </div>

              {/* Action Button inside AI reply */}
              {msg.actionLink && (
                <button
                  onClick={() => setCurrentScreen(msg.actionLink!)}
                  className="mt-1.5 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 hover:bg-emerald-100 transition-colors flex items-center gap-1"
                >
                  <span>Go to {msg.actionLink}</span>
                  <span>&rarr;</span>
                </button>
              )}
            </motion.div>
          ))}

          {/* Typing Indicator */}
          {isAiTyping && (
            <div className="flex items-center gap-1.5 bg-white border border-slate-100 px-3 py-2 rounded-2xl w-20 shadow-soft-sm">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" />
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:0.2s]" />
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:0.4s]" />
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
      )}

      {/* Floating Chat Input Bar */}
      <div className="mt-auto pt-3">
        <div className="flex items-center gap-2 bg-white rounded-full border border-slate-200/80 px-3 py-2 shadow-soft-md">
          <button
            onClick={() => showToast('Attachment: Uploading study materials & screenshots!')}
            className="p-1.5 text-slate-400 hover:text-slate-600 transition-colors"
            aria-label="Attach file"
          >
            <Paperclip size={18} />
          </button>

          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything..."
            className="flex-1 text-xs text-slate-800 placeholder-slate-400 bg-transparent focus:outline-none"
          />

          <button
            onClick={handleSend}
            disabled={!inputVal.trim() || isAiTyping}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
              inputVal.trim() && !isAiTyping
                ? 'bg-emerald-500 hover:bg-emerald-600 text-white active:scale-95 shadow-sm'
                : 'bg-slate-100 text-slate-300 cursor-not-allowed'
            }`}
            aria-label="Send message"
          >
            <ChevronRight size={18} className="stroke-[2.5]" />
          </button>
        </div>
      </div>
    </div>
  );
};
