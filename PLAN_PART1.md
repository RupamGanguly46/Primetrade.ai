# Primetrade.ai — Implementation Plan (Part 1)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite |
| Styling | Vanilla CSS (dark mode, glassmorphism, animations) |
| Fonts | Google Fonts: Inter, JetBrains Mono |
| Auth | Firebase Auth (Email/Password + Google OAuth) |
| Backend | Python FastAPI |
| AI Framework | LangGraph + LangChain with Google Gemini |
| Data | Pandas, Matplotlib, Seaborn |
| Code Execution | Subprocess-based Python executor |
| File Serving | FastAPI StaticFiles |

## Data Summary

### fear_greed_index.csv (2,644 rows)
- Columns: timestamp, value (0-100), classification, date
- Date range: 2018-02-01 to 2025-05-02
- Classifications: Fear(781), Greed(633), Extreme Fear(508), Neutral(396), Extreme Greed(326)

### historical_data.csv (211,224 rows)
- Columns: Account, Coin, Execution Price, Size Tokens, Size USD, Side, Timestamp IST, Start Position, Direction, Closed PnL, Transaction Hash, Order ID, Crossed, Fee, Trade ID, Timestamp
- 32 unique trader accounts, 246 unique coins
- Date range: 02-12-2024 to 25-04-2025
- Total PnL: $10.3M, 86,869 profitable trades, 17,539 losing trades
- Top coins: HYPE(68K), @107(30K), BTC(26K), ETH(11K), SOL(11K)
- Directions: Open Long, Close Long, Open Short, Close Short, Buy, Sell, etc.

## File Structure

```
e:\Primetrade.ai\
├── Assignment/                      # Source datasets (existing)
│   ├── fear_greed_index.csv
│   ├── historical_data.csv
│   └── DS Task.docx
│
├── backend/
│   ├── main.py                      # FastAPI app entry
│   ├── config.py                    # Env vars, paths
│   ├── requirements.txt
│   ├── .env.example
│   │
│   ├── routers/
│   │   ├── homepage.py              # GET /api/homepage
│   │   ├── workspace.py             # POST /api/upload, /api/chat, /api/files
│   │   └── auth.py                  # POST /api/auth/verify
│   │
│   ├── agents/
│   │   ├── graph.py                 # LangGraph state graph definition
│   │   ├── nodes.py                 # Agent nodes: router, analyst, coder, summarizer
│   │   └── prompts.py              # System prompts for each node
│   │
│   ├── tools/
│   │   ├── code_executor.py         # Runs matplotlib/seaborn code in subprocess
│   │   ├── data_tools.py            # Pandas cleaning, merging, profiling tools
│   │   └── file_tools.py            # File read/write utilities
│   │
│   ├── scripts/
│   │   └── precompute.py            # One-time: analyze datasets, generate homepage JSON
│   │
│   ├── precomputed/                 # Output from precompute.py
│   │   ├── homepage_data.json       # Q&As, insights, conclusions, code snippets
│   │   └── graphs/                  # Pre-generated PNG graphs
│   │
│   ├── uploads/                     # User-uploaded workspace files
│   ├── static/
│   │   ├── graphs/                  # Workspace-generated graph PNGs
│   │   └── cleaned/                 # Cleaned CSVs for download
│   └── data/                        # Symlink/copy of Assignment CSVs
│
├── frontend/
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   ├── .env.example
│   │
│   ├── public/
│   │   └── favicon.svg
│   │
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css                # Full design system
│       │
│       ├── config/
│       │   └── firebase.js          # Firebase init
│       │
│       ├── context/
│       │   ├── AuthContext.jsx       # Firebase auth state
│       │   └── WorkspaceContext.jsx  # Workspace state (files, chat, graphs)
│       │
│       ├── pages/
│       │   ├── Home.jsx             # Landing / demo page
│       │   ├── Workspace.jsx        # AI analysis workspace
│       │   ├── Login.jsx            # Login page
│       │   └── Signup.jsx           # Signup page
│       │
│       ├── components/
│       │   ├── Navbar.jsx
│       │   ├── HeroSection.jsx      # Scroll animation + CTA
│       │   ├── DatasetSection.jsx   # Two CSV viewers + download
│       │   ├── DataGrid.jsx         # Excel-like table component
│       │   ├── QASection.jsx        # Questions, answers, expandable
│       │   ├── GraphSection.jsx     # Graph cards grid
│       │   ├── GraphCard.jsx        # Single graph + meaning
│       │   ├── InsightsSection.jsx  # Insights + conclusions
│       │   ├── CodeSection.jsx      # Python code display
│       │   ├── CodeBlock.jsx        # Syntax highlighted code
│       │   ├── ChatPanel.jsx        # Conversation UI
│       │   ├── FilePanel.jsx        # Upload + file list
│       │   ├── WorkspaceGraphs.jsx  # Dynamic graph results
│       │   ├── WorkspaceInsights.jsx
│       │   ├── CleanedDataPanel.jsx # Download cleaned CSVs
│       │   ├── ProtectedRoute.jsx
│       │   └── Footer.jsx
│       │
│       └── utils/
│           └── api.js               # Axios/fetch wrappers
```
