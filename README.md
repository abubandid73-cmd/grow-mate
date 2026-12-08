# 🌿 Grow Mate — Production Mobile Application

> An Apple & Linear grade personal growth, habit tracking, and momentum platform engineered from the ground up to match the reference design.

![Grow Mate Banner](https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&q=80&w=1200)

## 📱 Product Architecture & Overview

**Grow Mate** is a mobile-first digital product designed for ambitious achievers who want to build daily momentum, track habits, learn with an interactive AI coach, and celebrate milestones in a thriving community.

### 🌟 Key Screens Implemented
1. **Home Screen (`/`)**:
   - Dynamic momentum greeting banner with rising growth vector ribbon
   - Dual consistency streak cards (`7 Days Consistency 🔥` & `Keep going! 🍃`)
   - Interactive circular progress ring (`50%`, `6/12 Tasks`, animated progress bar)
   - Weekly goals tracker with session counters (`Learn English` 75%)
   - AI smart recommendations card (`Optimize Your Study Routine` with quick plan starter)
   - Bottom navigation bar with elevated emerald action button `(+)`
2. **AI Assistant (`/ai`)**:
   - 3D friendly robot character with animated floating posture & glowing eyes
   - Speech bubble guidance: *"Hi! I'm your AI assistant. How can I help you today?"*
   - 4 Quick action cards: *Plan My Day*, *Motivate Me*, *Analyze Progress*, *Study Help*
   - Quick suggestions chips: *Plan my week*, *Improve focus*, *Study tips*
   - Interactive conversational chat with real-time response generation & screen shortcuts
3. **Analytics (`/analytics`)**:
   - Weekly, Monthly, and Yearly segmented filters
   - Interactive Recharts Spline Area Chart with emerald gradient and hover tooltips
   - Progress delta indicator: `+24% ↑ Compared to last week (86%)`
   - Key Stats 2x2 grid: `24 Tasks Done`, `12h Focus Time`, `5 Day Streak`, `92% Goal Achieved`
   - Pro Tip card with upward momentum illustration
4. **Achievements (`/achievements`)**:
   - Glowing 3D hexagonal badge with star emblem (`Level 12`, `2,340 / 5,000 XP`)
   - Badges, Rewards, and Stats segmented tabs
   - 6 Badge grid: *Consistent (7d)*, *Goal Crusher*, *Learner*, *Productive*, *Early Bird*, *Social*
   - Next Achievement progress bar (`Task Master` 80%)
   - Interactive badge detail modal with confetti celebration
5. **Community (`/community`)**:
   - "Grow Together" hero card with 3D learner avatars around an emerald globe
   - Popular communities: *Study Buddies* (24.5K), *Productivity Kings* (18.7K), *Self Development* (32.1K)
   - One-tap Join/Leave toggle with live member count updates
   - Friends roster with streak badges and friend profiles
6. **Calendar (`/calendar`)**:
   - Month, Week, Day segmented view
   - Interactive month calendar for November 2026 with Sunday Nov 1 highlighted
   - "Today's Plan" interactive checklist (*Learn English*, *Complete 6 tasks*, *Read a book*)
   - Full-width `+ Add Event` button
7. **Projects (`/projects`)**:
   - "My Projects" and "Shared" segmented toggle
   - Projects list: *Learn English* (75%), *Build Startup Idea* (20%), *Fitness Journey* (57%), *Personal Finance* (33%)
   - 3-dot options menu for edit, add task, and delete
8. **Profile (`/profile`)**:
   - Profile header with glowing emerald avatar ring (`Abu Dabi`, `@abdabi_uz`)
   - Stats row: `Level 12`, `2.3K XP`, `7 Day Streak`
   - Quick settings menu: *My Goals*, *Settings*, *Notifications*, *Help & Support*, *About*
   - Live profile edit dialog with name, bio, and username updates

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend Framework** | React 18, TypeScript, Vite 6 |
| **Styling & UI Tokens** | Tailwind CSS v3.4, Custom Plus Jakarta Sans Typography |
| **Motion & Dynamics** | Framer Motion, Canvas Confetti |
| **Data Visualization** | Recharts v2.15 (Spline Area Chart, Gauge Meters) |
| **Iconography** | Lucide React |
| **Backend API** | Node.js, Express, TypeScript (REST API) |
| **Data Layer** | Relational in-memory & file-backed persistent database (`server/data/db.json`) + Client LocalStorage Cache |

---

## 🚀 Running the Project

### Prerequisites
Node.js (v20+) and npm.

### Quick Start
```bash
cd /Users/iosdevcentr/Desktop/growmate

# 1. Start the Backend API Server (Port 4000)
npm run server

# 2. In another terminal, start the Frontend Vite Dev Server (Port 5173)
npm run dev
```

Open your browser at:
- **Frontend App**: [http://localhost:5173](http://localhost:5173)
- **Backend API**: [http://localhost:4000/api/health](http://localhost:4000/api/health)

---

## 📱 Viewport Modes Included
In the top showcase toolbar, toggle between:
- 📱 **iPhone 16 Pro Viewport**: Realistic mobile frame with dynamic island, status bar, and home indicator.
- 🖼️ **8-Screens Gallery**: Displays all 8 screens from the reference design side-by-side.
- 💻 **Responsive Viewport**: Adapts cleanly across tablets and desktop monitors.

