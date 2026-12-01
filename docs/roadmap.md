# OverlayAgent — 12-Week Execution Roadmap

## Phase 1: Foundation (Weeks 1–4)

### Week 1 — Extension Skeleton
- [ ] Load unpacked extension in Chrome, verify side panel opens
- [ ] `background.js` captures tab screenshot successfully
- [ ] DOM extraction (`extractPageContext`) returns structured JSON for a Meesho page
- [ ] Chrome messaging (background ↔ side panel ↔ content script) round-trip tested

### Week 2 — Backend + Gemini Vision
- [ ] FastAPI server running locally with `/health` and `/plan` endpoints
- [ ] Gemini multimodal call: upload a product image → receive JSON plan
- [ ] Screenshot + DOM text both sent in one Gemini request
- [ ] Manual test: plan output describes correct selectors for Meesho listing page

### Week 3 — Form Filling (Meesho MVP)
- [ ] `content.js` fills product title field (React-compatible input events)
- [ ] Multi-field fill: title, description, price, category
- [ ] PlanConfirmation UI shows all steps before execution
- [ ] User can cancel or approve — no auto-submit

### Week 4 — Email + Description Drafting
- [ ] `/draft` endpoint: email type returns Subject / To / Body
- [ ] `inject_text` action works in Gmail compose (contenteditable)
- [ ] Humanize toggle: compare outputs with and without
- [ ] Quick prompt buttons in ChatPanel tested end-to-end

---

## Phase 2: Agent Loop (Weeks 5–8)

### Week 5 — Multi-Step Tasks
- [ ] Sequential step execution with 300ms inter-step delay
- [ ] Step result display (✅/❌) in real time
- [ ] Error recovery: failed step logged, remaining steps continue

### Week 6 — Cross-Tab Transfer
- [ ] Background service worker coordinates two active tabs
- [ ] "Copy ChatGPT conversation → Claude" workflow tested
- [ ] DOM extraction works on ChatGPT and Claude pages

### Week 7 — Auth + Supabase
- [ ] Supabase project created, `users` and `task_logs` tables set up
- [ ] Google OAuth via Supabase Auth
- [ ] Task count tracked per user (free tier cap at 20)

### Week 8 — Stripe Billing
- [ ] Stripe Checkout integration (Pro \$12/mo)
- [ ] Usage-based metering: increment counter on each task execution
- [ ] Paywall: tasks blocked when free tier limit reached

---

## Phase 3: Beta + Launch (Weeks 9–12)

### Week 9 — Beta Testing
- [ ] 20 Meesho/Flipkart sellers recruited (WhatsApp/Telegram groups)
- [ ] Feedback form embedded in Settings panel
- [ ] Error tracking (Sentry free tier) added to backend

### Week 10 — Hardening
- [ ] Rate limiting enforced (60 req/min per IP)
- [ ] Selector fallback: if CSS selector fails, re-query Gemini with error context
- [ ] Screenshots opted-out by default on HTTPS banking/payment domains

### Week 11 — Product Hunt Prep
- [ ] Landing page deployed (Vercel, single page)
- [ ] Demo video recorded (Loom, < 90 seconds)
- [ ] Extension submitted to Chrome Web Store

### Week 12 — Launch
- [ ] Product Hunt launch
- [ ] Posts in r/Entrepreneur, IndieHackers, seller WhatsApp groups
- [ ] 100 installs goal → track via extension update manifest analytics

---

## Beachhead Workflow (Ship This First)

**"Meesho/Flipkart seller listing assistant"**

1. Seller opens the new listing page
2. Opens OverlayAgent side panel
3. Types: *"Fill all product fields from the image visible on screen"*
4. Agent captures tab screenshot + form DOM
5. Gemini extracts: title, description, price, category, tags
6. PlanConfirmation shows all fills — seller clicks **Run**
7. Fields auto-filled. Seller reviews and submits manually.

This alone is a real business: sellers list 50–200 products/day manually.
