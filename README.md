# OverlayAgent

> A screen-aware AI agent overlay — reads what's on your browser tab and automates web tasks via natural language.

**Core loop:** Screenshot + DOM context → Understand intent → Plan steps → Confirm with user → Execute → Done.

---

## ✨ What It Does

> *"As a Meesho seller I need to fill product details on a website. I load the picture, give a command to my agent, and it generates all the details from the image."*

> *"On any site — Render or any other platform — I can give a task, and the system performs it directly on that site. Instead of typing, copying, and taking multiple steps, it auto-fills the fields."*

> *"If I need to draft an email, an application, or a request for a free Coursera course, it writes the appropriate text. In emails it creates the subject, recipient, and body; on Coursera it creates the description, vagairah-vagairah, jo bhi hai."*

> *"Just as I do in ChatGPT, it can access my full ChatGPT conversation, create a prompt containing all the chat content, and when I switch to Claude it automatically pastes the prompt there, so I just click send and Claude receives the entire conversation."*

**Unlike Gemini Web (which only answers questions), OverlayAgent can execute any web task.**

---

## 🗂️ Project Structure

```
overlay-agent/
├── extension/                  # Chrome Extension (Manifest V3 + React)
│   ├── manifest.json           # Extension config
│   ├── background.js           # Service worker — tab capture, message routing
│   ├── content.js              # DOM action executor (fill, click, inject text)
│   ├── sidepanel.html          # Side panel entry point
│   └── src/
│       ├── App.tsx             # Root component (Chat | Settings tabs)
│       ├── components/
│       │   ├── ChatPanel.tsx       # Main interaction UI
│       │   ├── PlanConfirmation.tsx # Human-in-the-loop confirmation gate
│       │   ├── SettingsPanel.tsx   # Settings UI
│       │   └── StatusBadge.tsx     # Agent state indicator
│       ├── hooks/
│       │   ├── useAgent.ts         # Core agent loop state machine
│       │   └── useSettings.ts      # Settings persistence
│       ├── services/
│       │   ├── chrome.service.ts   # chrome.* API wrappers
│       │   ├── api.service.ts      # Backend API client
│       │   └── storage.service.ts  # chrome.storage.local wrappers
│       ├── types/index.ts          # Shared TypeScript interfaces
│       └── utils/id.ts
│
└── backend/                    # FastAPI backend
    ├── app/
    │   ├── main.py             # App entry, CORS, routers
    │   ├── core/
    │   │   ├── config.py       # Settings from env vars (pydantic-settings)
    │   │   └── logging.py      # Structured logging setup
    │   ├── models/
    │   │   ├── plan.py         # Request/response schemas for /plan
    │   │   └── draft.py        # Request/response schemas for /draft
    │   ├── services/
    │   │   └── gemini_service.py  # All Gemini API logic (isolated here)
    │   └── api/v1/routes/
    │       ├── plan.py         # POST /api/v1/plan
    │       ├── draft.py        # POST /api/v1/draft
    │       └── health.py       # GET /health
    ├── tests/
    │   └── test_plan.py
    ├── requirements.txt
    └── .env.example
```

---

## 🚀 Quick Start

### 1. Backend

```powershell
cd overlay-agent\backend

# Create virtual environment
python -m venv .venv
.venv\Scripts\activate

# Install deps
pip install -r requirements.txt

# Configure your Gemini API key
copy .env.example .env
# Edit .env and set GEMINI_API_KEY=your-key-here

# Run server
uvicorn app.main:app --reload --port 8000
```

API docs at: http://localhost:8000/docs

### 2. Chrome Extension

```powershell
cd overlay-agent\extension
npm install
npm run build      # outputs to extension/dist/
```

Then in Chrome:
1. Navigate to `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked** → select `overlay-agent\extension\dist`
4. Click the OverlayAgent icon → side panel opens

---

## 🔑 Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `GEMINI_API_KEY` | ✅ | — | Get free at [aistudio.google.com/apikey](https://aistudio.google.com/apikey) |
| `GEMINI_MODEL` | ❌ | `gemini-4-hydrogen` | Swap to `gemini-4-carbon` for best quality |
| `DEBUG` | ❌ | `false` | Enable FastAPI debug mode |
| `PORT` | ❌ | `8000` | Server port |

---

## 🏗️ Architecture

```
Chrome Extension (Side Panel)
  │
  ├── background.js (Service Worker)
  │     ├── Tab screenshot capture
  │     ├── DOM context extraction
  │     └── Action dispatch to content.js
  │
  ├── content.js (Content Script)
  │     ├── fill — native input value setter + React-compatible events
  │     ├── click — focus + click
  │     ├── inject_text — contenteditable (Gmail, etc.)
  │     └── highlight — visual confirmation ring
  │
  └── src/ (React side panel UI)
        ├── useAgent.ts — state machine (idle→capturing→planning→confirming→executing→done)
        └── services/ — typed API wrappers

FastAPI Backend
  ├── POST /api/v1/plan   — Gemini vision + JSON plan generation
  ├── POST /api/v1/draft  — Gemini text generation (email, descriptions)
  └── GET  /health        — Service health check
```

---

## ⚠️ Safety Principles

- **Confirm before execute**: by default, the user reviews all planned steps before any DOM action runs.
- **No auto-submit**: the agent fills fields but never submits forms autonomously.
- **No screenshot storage**: screenshots are sent to Gemini in real time and not stored.
- **Sanitised values**: all injected text is stripped of null bytes and capped at 10 000 chars.
- **ToS awareness**: frame usage as "personal assistant" not "bot"; always respect site terms.

---

## 🗺️ Roadmap

| Phase | Timeline | Features |
|---|---|---|
| MVP (v0.1) | Weeks 1–6 | Form filling, email/description drafting, humanize toggle |
| Agent (v0.2) | Weeks 7–10 | Multi-step tasks, cross-tab transfer, saved recipes |
| Scale (v0.3) | Weeks 11–16 | Background tasks, voice commands, Electron desktop app |

---

## 💰 Monetisation

| Tier | Price | Includes |
|---|---|---|
| Free | \$0 | 20 tasks/month |
| Pro | \$12/mo | 500 tasks, humanize, recipes |
| Business | \$49/mo | Unlimited, multi-account |
| Pay-as-you-go | \$0.05/task | For occasional users |

---

## 📄 License

MIT
