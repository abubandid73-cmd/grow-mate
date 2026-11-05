import express, { Request, Response } from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Persistent database file path
const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.resolve(DATA_DIR, 'db.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initial Database Schema & Seed Data
const initialDatabase = {
  user: {
    id: 'user-abu-dabi',
    name: 'Abu Dabi',
    username: '@abdabi_uz',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400',
    level: 12,
    xp: 2340,
    nextLevelXp: 5000,
    streak: 7,
    email: 'abudabi@example.com',
    bio: 'Passionate learner, building habits one day at a time 🚀',
    consistencyDays: 7,
    isPro: true,
  },
  tasks: [
    { id: 't-1', title: 'Learn English', duration: '30 min', completed: true, date: '2026-11-01', time: '09:00 AM', category: 'study', projectId: 'p-1' },
    { id: 't-2', title: 'Complete 6 tasks', duration: '45 min', completed: true, date: '2026-11-01', time: '10:30 AM', category: 'work', projectId: 'p-2' },
    { id: 't-3', title: 'Read a book', duration: '20 min', completed: false, date: '2026-11-01', time: '04:00 PM', category: 'growth', projectId: 'p-1' },
    { id: 't-4', title: 'Review weekly budget', duration: '15 min', completed: true, date: '2026-11-01', time: '11:30 AM', category: 'personal', projectId: 'p-4' },
    { id: 't-5', title: 'Morning stretch & cardio', duration: '25 min', completed: true, date: '2026-11-01', time: '07:30 AM', category: 'fitness', projectId: 'p-3' },
    { id: 't-6', title: 'Draft landing page wireframe', duration: '50 min', completed: true, date: '2026-11-01', time: '02:00 PM', category: 'work', projectId: 'p-2' },
    { id: 't-7', title: 'Vocabulary flashcards practice', duration: '20 min', completed: true, date: '2026-11-01', time: '03:15 PM', category: 'study', projectId: 'p-1' },
    { id: 't-8', title: 'Deep breathing & meditation', duration: '10 min', completed: false, date: '2026-11-01', time: '05:30 PM', category: 'growth', projectId: 'p-3' },
    { id: 't-9', title: 'Plan tomorrow schedule', duration: '15 min', completed: false, date: '2026-11-01', time: '07:00 PM', category: 'growth' },
    { id: 't-10', title: 'English listening podcast', duration: '30 min', completed: false, date: '2026-11-01', time: '08:00 PM', category: 'study', projectId: 'p-1' },
    { id: 't-11', title: 'Sync with study group', duration: '40 min', completed: false, date: '2026-11-01', time: '08:30 PM', category: 'growth' },
    { id: 't-12', title: 'Daily reflection journal', duration: '15 min', completed: false, date: '2026-11-01', time: '09:30 PM', category: 'growth' }
  ],
  projects: [
    { id: 'p-1', title: 'Learn English', icon: 'book', completedTasks: 3, totalTasks: 4, progress: 75, color: '#22C55E', description: 'Master conversational fluency, grammar, and expand vocabulary by 500 words.', isShared: false },
    { id: 'p-2', title: 'Build Startup Idea', icon: 'lightbulb', completedTasks: 1, totalTasks: 5, progress: 20, color: '#10B981', description: 'Launch MVP for productivity habit tracker with real AI insights.', isShared: false },
    { id: 'p-3', title: 'Fitness Journey', icon: 'dumbbell', completedTasks: 4, totalTasks: 7, progress: 57, color: '#16A34A', description: 'Daily consistency with cardio, strength training, and nutrition tracking.', isShared: false },
    { id: 'p-4', title: 'Personal Finance', icon: 'chart', completedTasks: 2, totalTasks: 6, progress: 33, color: '#4ADE80', description: 'Optimize monthly savings rate and manage investment portfolio.', isShared: false }
  ],
  goals: [
    { id: 'g-1', title: 'Learn English', icon: 'book', completedSessions: 3, totalSessions: 4, progress: 75, category: 'Language', period: 'weekly' },
    { id: 'g-2', title: 'Morning Workouts', icon: 'dumbbell', completedSessions: 5, totalSessions: 6, progress: 83, category: 'Health', period: 'weekly' }
  ],
  calendarEvents: [
    { id: 'ev-1', title: 'Learn English', date: '2026-11-01', time: '09:00 AM', duration: '30 min', category: 'Study', completed: true },
    { id: 'ev-2', title: 'Complete 6 tasks', date: '2026-11-01', time: '10:30 AM', duration: '45 min', category: 'Focus', completed: true },
    { id: 'ev-3', title: 'Read a book', date: '2026-11-01', time: '04:00 PM', duration: '20 min', category: 'Reading', completed: false }
  ],
  communities: [
    { id: 'c-1', name: 'Study Buddies', members: '24.5K members', rawMembers: 24520, isJoined: true },
    { id: 'c-2', name: 'Productivity Kings', members: '18.7K members', rawMembers: 18740, isJoined: false },
    { id: 'c-3', name: 'Self Development', members: '32.1K members', rawMembers: 32100, isJoined: false }
  ]
};

// Helper: Read DB
function readDb() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDatabase, null, 2));
    return initialDatabase;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    return initialDatabase;
  }
}

// Helper: Write DB
function writeDb(data: any) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// --- REST API ROUTES ---

// Health
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'Grow Mate API', timestamp: new Date().toISOString() });
});

// User Profile
app.get('/api/user', (req: Request, res: Response) => {
  const db = readDb();
  res.json(db.user);
});

app.put('/api/user', (req: Request, res: Response) => {
  const db = readDb();
  db.user = { ...db.user, ...req.body };
  writeDb(db);
  res.json(db.user);
});

// Tasks
app.get('/api/tasks', (req: Request, res: Response) => {
  const db = readDb();
  res.json(db.tasks);
});

app.post('/api/tasks', (req: Request, res: Response) => {
  const db = readDb();
  const newTask = {
    id: `t-${Date.now()}`,
    ...req.body,
    completed: false,
    date: req.body.date || '2026-11-01',
  };
  db.tasks.unshift(newTask);
  writeDb(db);
  res.status(201).json(newTask);
});

app.patch('/api/tasks/:id', (req: Request, res: Response) => {
  const db = readDb();
  const idx = db.tasks.findIndex((t: any) => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Task not found' });

  db.tasks[idx] = { ...db.tasks[idx], ...req.body };
  writeDb(db);
  res.json(db.tasks[idx]);
});

app.delete('/api/tasks/:id', (req: Request, res: Response) => {
  const db = readDb();
  db.tasks = db.tasks.filter((t: any) => t.id !== req.params.id);
  writeDb(db);
  res.json({ success: true });
});

// Projects
app.get('/api/projects', (req: Request, res: Response) => {
  const db = readDb();
  res.json(db.projects);
});

app.post('/api/projects', (req: Request, res: Response) => {
  const db = readDb();
  const newProj = {
    id: `p-${Date.now()}`,
    ...req.body,
    completedTasks: 0,
    totalTasks: 1,
    progress: 0,
  };
  db.projects.unshift(newProj);
  writeDb(db);
  res.status(201).json(newProj);
});

// Calendar
app.get('/api/calendar', (req: Request, res: Response) => {
  const db = readDb();
  res.json(db.calendarEvents);
});

app.post('/api/calendar', (req: Request, res: Response) => {
  const db = readDb();
  const newEvent = {
    id: `ev-${Date.now()}`,
    ...req.body,
    completed: false,
  };
  db.calendarEvents.push(newEvent);
  writeDb(db);
  res.status(201).json(newEvent);
});

// AI Chat Coaching
app.post('/api/ai/chat', (req: Request, res: Response) => {
  const { message, userContext } = req.body;
  const lower = (message || '').toLowerCase();

  let reply = "I'm analyzing your current progress. Let's make today super productive!";
  let suggestions = ['Plan my day', 'Review stats', 'Motivate me'];

  if (lower.includes('plan') || lower.includes('day')) {
    reply = "Here is your optimized plan for today, Abu Dabi:\n\n1. 09:00 AM — Learn English (30 min) ✅\n2. 10:30 AM — Work Focus Block (45 min)\n3. 04:00 PM — Read a Book (20 min)\n\nYou are at 50% completion. Complete 2 more tasks to unlock Level 13!";
    suggestions = ['Add focus block', 'View calendar'];
  } else if (lower.includes('motivate') || lower.includes('streak')) {
    reply = "You're on a 7-day consistency streak! 🔥 Build momentum today by doing just one small habit now!";
    suggestions = ['Start timer', 'Check achievements'];
  }

  res.json({
    reply,
    suggestions,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  });
});

app.listen(PORT, () => {
  console.log(`Grow Mate backend API running on http://localhost:${PORT}`);
});
