# Repository Agent Ledger — `Web-companion`

> Single-file repository ledger for AI agents and developers connected via GitHub.

## 1. Repository & Contact Metadata
- **Repository Name:** `Web-companion`
- **GitHub URL:** https://github.com/ayushkushwaha020/Web-companion
- **Default Branch:** `main`
- **Visibility:** Public
- **Primary Language:** TypeScript
- **Description:** No repository description set on GitHub.
- **GitHub Created At:** `2026-12-01T09:47:17Z`
- **Last Pushed At:** `2026-12-01T13:53:15Z`

### Maintainer & Contributor Contacts
- `Ayush Kushwaha <ayushkush880@gmail.com>`

## 2. Creation Details & Commit History
- **Total Commits (on `main` prior to ledger commit):** `7`
- **Initial Commit:** `b923136` on `2026-12-01 15:23:27 +0530` by `Ayush Kushwaha <ayushkush880@gmail.com>` — *feat: initial OverlayAgent extension, FastAPI backend, and Render blueprint*

### Commit Log
  1. `b923136` | `2026-12-01 15:23:27 +0530` | `Ayush Kushwaha <ayushkush880@gmail.com>` | feat: initial OverlayAgent extension, FastAPI backend, and Render blueprint
  2. `65fffc5` | `2026-12-01 15:34:50 +0530` | `Ayush Kushwaha <ayushkush880@gmail.com>` | fix(extension): add tsconfig.json, fix StatusBadge icon type, add spin animation
  3. `6778071` | `2026-12-01 15:54:37 +0530` | `Ayush Kushwaha <ayushkush880@gmail.com>` | fix(backend): add retry and fallback models for Gemini 503 high-demand errors
  4. `7a460ed` | `2026-12-01 16:08:39 +0530` | `Ayush Kushwaha <ayushkush880@gmail.com>` | feat: cut token usage, add smart screenshot mode, BYOK support, and multi-key pool
  5. `58b7475` | `2026-12-01 18:33:18 +0530` | `Ayush Kushwaha <ayushkush880@gmail.com>` | fix: auto-inject content.js on active tabs and speed up execution + fallback
  6. `f4db882` | `2026-12-01 19:20:57 +0530` | `Ayush Kushwaha <ayushkush880@gmail.com>` | fix: SEO audit landing/robots/sitemap, contenteditable extraction, 0-step Q&A UX, manifest security
  7. `12121ca` | `2026-12-01 19:23:08 +0530` | `Ayush Kushwaha <ayushkush880@gmail.com>` | fix(backend): allow direct Q&A answers in summary with empty steps

## 3. Commands & Scripts
```bash
cd extension && npm install
cd extension && npm run dev  # vite
cd extension && npm run build  # tsc && vite build
cd extension && npm run preview  # vite preview
cd extension && npm run lint  # eslint src --ext ts,tsx --report-unused-disable-directives --max-warnings 0
pip install -r backend\requirements.txt
```

## 4. Repository Structure
- **Top-Level Entries:** `backend/`, `docs/`, `extension/`, `.gitignore`, `README.md`, `render.yaml`
- `backend/`: `.env.example`, `app/`, `requirements.txt`, `tests/`
- `docs/`: `roadmap.md`
- `extension/`: `background.js`, `content.js`, `manifest.json`, `package-lock.json`, `package.json`, `sidepanel.html`, `src/`, `tsconfig.json`, `vite.config.ts`

## 5. Architecture, Deployment & SEO Notes
- `backend\requirements.txt` packages: `fastapi>=0.115.0`, `uvicorn[standard]>=0.30.0`, `pydantic>=2.8.0`, `pydantic-settings>=2.4.0`, `google-genai>=3.5.0`, `pytest>=8.0.0`, `pytest-asyncio>=0.23.0`, `httpx>=0.27.0           # for TestClient in tests`
- Contains `render.yaml` Blueprint configuration for Render deployment.

## 6. README Excerpt
```markdown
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
```
