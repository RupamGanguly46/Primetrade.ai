# Primetrade.ai — Implementation Plan (Part 3: Frontend Pages & Setup)

## Page Layouts

### Page 1: Home (`/`)

```
┌─────────────────────────────────────────────────────────┐
│  NAVBAR: [Logo] Primetrade.ai      [Login] [Sign Up]   │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  HERO SECTION (full viewport height)                    │
│  ┌───────────────────────────────────────┐              │
│  │  Scroll-driven text animation:        │              │
│  │  Letters of "PRIMETRADE.AI" reveal    │              │
│  │  with glow + particle effect          │              │
│  │                                       │              │
│  │  Subtitle: "AI-Powered Trading        │              │
│  │  Intelligence"                        │              │
│  │                                       │              │
│  │  [✦ Start Analyzing] ← CTA button    │              │
│  │  (→ /login if unauth, /workspace)     │              │
│  └───────────────────────────────────────┘              │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  DATASETS SECTION                                       │
│  Section title: "The Data"                              │
│                                                         │
│  ┌──────────────────┐  ┌──────────────────┐            │
│  │ Fear & Greed     │  │ Historical       │            │
│  │ Index            │  │ Trader Data      │            │
│  │ ┌──────────────┐ │  │ ┌──────────────┐ │            │
│  │ │ DataGrid     │ │  │ │ DataGrid     │ │            │
│  │ │ (paginated   │ │  │ │ (paginated   │ │            │
│  │ │  sortable    │ │  │ │  sortable    │ │            │
│  │ │  scrollable) │ │  │ │  scrollable) │ │            │
│  │ └──────────────┘ │  │ └──────────────┘ │            │
│  │ [⬇ Download CSV] │  │ [⬇ Download CSV] │            │
│  └──────────────────┘  └──────────────────┘            │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  Q&A SECTION                                            │
│  Section title: "Key Questions & Answers"               │
│                                                         │
│  ┌──────────────────────────────────────────┐           │
│  │ Q: How does sentiment affect profit...?  │           │
│  │ A: During Extreme Fear periods...        │           │
│  │ [▼ Know More] ← expands to show         │           │
│  │    deeper analysis, stats, related graph │           │
│  └──────────────────────────────────────────┘           │
│  ┌──────────────────────────────────────────┐           │
│  │ Q: Which coins perform best...?          │           │
│  │ A: ...                                   │           │
│  │ [▼ Know More]                            │           │
│  └──────────────────────────────────────────┘           │
│  ... (6-8 Q&A cards)                                    │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  GRAPHS SECTION                                         │
│  Section title: "Visual Analysis"                       │
│                                                         │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐      │
│  │ Graph 1     │ │ Graph 2     │ │ Graph 3     │      │
│  │ [PNG img]   │ │ [PNG img]   │ │ [PNG img]   │      │
│  │ Title       │ │ Title       │ │ Title       │      │
│  │ Meaning txt │ │ Meaning txt │ │ Meaning txt │      │
│  └─────────────┘ └─────────────┘ └─────────────┘      │
│  ... (grid of 8-10 cards, 2-3 per row)                  │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  CODE SECTION                                           │
│  Section title: "The Code Behind the Analysis"          │
│                                                         │
│  ┌──────────────────────────────────────────┐           │
│  │ Tab bar: [Data Merge] [Cleaning] [Graphs]│           │
│  │ ┌──────────────────────────────────────┐ │           │
│  │ │ Syntax-highlighted Python code       │ │           │
│  │ │ with line numbers                    │ │           │
│  │ │ (dark theme, JetBrains Mono font)    │ │           │
│  │ └──────────────────────────────────────┘ │           │
│  └──────────────────────────────────────────┘           │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  INSIGHTS & CONCLUSIONS SECTION                         │
│  ┌────────────────────┐ ┌────────────────────┐         │
│  │ 💡 Key Insights    │ │ 📋 Conclusions     │         │
│  │ • Bullet 1         │ │ Summary paragraph  │         │
│  │ • Bullet 2         │ │ covering main      │         │
│  │ • ...              │ │ findings           │         │
│  └────────────────────┘ └────────────────────┘         │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  FOOTER                                                 │
│  Primetrade.ai © 2025 | [Start Analyzing] CTA          │
└─────────────────────────────────────────────────────────┘
```

### Page 2: Login (`/login`)
- Centered glassmorphic card
- Email + password fields
- "Sign in with Google" button
- Link to signup
- Background: animated gradient mesh

### Page 3: Signup (`/signup`)
- Same style as Login
- Email + password + confirm password
- "Sign up with Google" button
- Link to login

### Page 4: Workspace (`/workspace`) — Protected Route

```
┌─────────────────────────────────────────────────────────┐
│  NAVBAR: [Logo]  Primetrade.ai       [User] [Logout]   │
├────────────┬────────────────────────────────────────────┤
│            │                                            │
│  LEFT      │  MAIN CONTENT (scrollable)                │
│  SIDEBAR   │                                            │
│            │  ┌────────────────────────────────────┐    │
│  ┌───────┐ │  │ UPLOADED FILES                     │    │
│  │Files  │ │  │ ┌──────┐ ┌──────┐ ┌──────┐       │    │
│  │Panel  │ │  │ │file1 │ │file2 │ │ +Add │       │    │
│  │       │ │  │ │[⬇][✕]│ │[⬇][✕]│ │Files │       │    │
│  │• f1.csv│ │  │ └──────┘ └──────┘ └──────┘       │    │
│  │• f2.csv│ │  └────────────────────────────────────┘    │
│  │       │ │                                            │
│  │[+Add] │ │  ┌────────────────────────────────────┐    │
│  │       │ │  │ CLEANED DATASETS                   │    │
│  │───────│ │  │ • cleaned_file1.csv [⬇ Download]   │    │
│  │Cleaned│ │  │ • cleaned_file2.csv [⬇ Download]   │    │
│  │• c1   │ │  └────────────────────────────────────┘    │
│  │• c2   │ │                                            │
│  │       │ │  ┌────────────────────────────────────┐    │
│  └───────┘ │  │ CONVERSATION                       │    │
│            │  │ ┌─────────────────────────────┐    │    │
│            │  │ │ User: Analyze the trading... │    │    │
│            │  │ └─────────────────────────────┘    │    │
│            │  │ ┌─────────────────────────────┐    │    │
│            │  │ │ AI: I've analyzed your data..│    │    │
│            │  │ └─────────────────────────────┘    │    │
│            │  │                                    │    │
│            │  │ ┌────────────────────────┐[Analyze]│    │
│            │  │ │ Multi-line prompt area │         │    │
│            │  │ │ (auto-expand textarea) │         │    │
│            │  │ └────────────────────────┘         │    │
│            │  └────────────────────────────────────┘    │
│            │                                            │
│            │  ┌────────────────────────────────────┐    │
│            │  │ GENERATED GRAPHS                   │    │
│            │  │ ┌──────┐ ┌──────┐ ┌──────┐        │    │
│            │  │ │Graph1│ │Graph2│ │Graph3│        │    │
│            │  │ │+title│ │+title│ │+title│        │    │
│            │  │ └──────┘ └──────┘ └──────┘        │    │
│            │  └────────────────────────────────────┘    │
│            │                                            │
│            │  ┌────────────────────────────────────┐    │
│            │  │ INSIGHTS & CONCLUSIONS             │    │
│            │  │ • AI-generated bullet insights     │    │
│            │  │ • Conclusion paragraph             │    │
│            │  └────────────────────────────────────┘    │
└────────────┴────────────────────────────────────────────┘
```

---

## Design System (index.css)

### Color Palette
```css
--bg-primary: #0a0e17;       /* Deep dark navy */
--bg-secondary: #111827;     /* Card backgrounds */
--bg-glass: rgba(17,24,39,0.7); /* Glassmorphism */
--accent-1: #6366f1;         /* Indigo */
--accent-2: #8b5cf6;         /* Purple */
--accent-gradient: linear-gradient(135deg, #6366f1, #8b5cf6, #a855f7);
--text-primary: #f1f5f9;
--text-secondary: #94a3b8;
--border: rgba(99,102,241,0.2);
--success: #10b981;
--danger: #ef4444;
--warning: #f59e0b;
```

### Key Visual Effects
- **Glassmorphism**: `backdrop-filter: blur(16px); border: 1px solid var(--border);`
- **Glow**: `box-shadow: 0 0 30px rgba(99,102,241,0.15);`
- **Scroll reveal**: IntersectionObserver-driven CSS class toggling
- **Hero text animation**: CSS keyframes with `clip-path` reveal + text glow
- **Hover micro-animations**: `transform: translateY(-2px); transition: 0.3s;`
- **Loading states**: Pulse/skeleton animations

---

## Setup & Run Instructions

### Prerequisites
- Node.js 18+
- Python 3.10+
- Firebase project (create later)
- Google AI API key (Gemini)

### Backend Setup
```bash
cd e:\Primetrade.ai\backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt

# Create .env file with:
# GEMINI_API_KEY=your_key
# FIREBASE_CREDENTIALS_PATH=./firebase-service-account.json

# Copy dataset files
copy ..\Assignment\*.csv data\

# Run precompute (one-time, generates homepage data)
python scripts/precompute.py

# Start server
uvicorn main:app --reload --port 8000
```

### Frontend Setup
```bash
cd e:\Primetrade.ai\frontend
npm install
# Create .env with Firebase config (placeholder for now)
npm run dev
```

### Environment Variables

**Backend `.env`:**
```
GEMINI_API_KEY=
FIREBASE_CREDENTIALS_PATH=./firebase-service-account.json
UPLOAD_DIR=./uploads
STATIC_DIR=./static
PRECOMPUTED_DIR=./precomputed
DATA_DIR=./data
CORS_ORIGINS=http://localhost:5173
```

**Frontend `.env`:**
```
VITE_API_URL=http://localhost:8000
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

---

## Implementation Order

1. **Backend foundation**: `main.py`, `config.py`, `requirements.txt`, directory structure
2. **Precompute script**: Analyze datasets, generate graphs + JSON
3. **Homepage API**: Serve precomputed data
4. **Frontend Vite setup**: Init project, design system CSS
5. **Homepage UI**: Hero, DataGrid, Q&A, Graphs, Code, Insights sections
6. **Auth pages**: Firebase init, Login, Signup, AuthContext
7. **Workspace API**: Upload, chat, file management endpoints
8. **LangGraph agents**: Router → Profiler → Cleaner → Coder → Insight nodes
9. **Code executor tool**: Subprocess-based Python runner
10. **Workspace UI**: All panels, real-time updates from agent
11. **Polish**: Animations, loading states, error handling, responsive

---

## Dependencies

### Backend (requirements.txt)
```
fastapi==0.115.0
uvicorn[standard]==0.30.0
python-dotenv==1.0.1
python-multipart==0.0.9
pandas==2.2.2
matplotlib==3.9.2
seaborn==0.13.2
langchain-core==0.3.0
langchain-google-genai==2.0.0
langgraph==0.2.0
firebase-admin==6.5.0
aiofiles==24.1.0
```

### Frontend (package.json key deps)
```json
{
  "react": "^18.3.0",
  "react-dom": "^18.3.0",
  "react-router-dom": "^6.26.0",
  "firebase": "^10.13.0",
  "axios": "^1.7.0"
}
```
