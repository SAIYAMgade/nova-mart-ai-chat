# NovaMart AI Live Chat Agent

NovaMart AI Live Chat Agent is a full-stack take-home project for the Spur Founding Full-Stack Engineer assignment. It simulates a customer support live chat widget where a user asks store-policy questions, the backend persists the conversation, calls a real LLM provider, and the frontend renders the AI support response in a polished chat UI.

The fictional store is **NovaMart**, an e-commerce store for electronics and lifestyle products. The AI agent is seeded with NovaMart knowledge for shipping, returns, refunds, warranty, support hours, payments, tracking, and popular products.

## What Is Included

- TypeScript + Express backend
- SQLite persistence with `better-sqlite3`
- Real LLM integration through Gemini API
- Optional Anthropic Claude integration
- Free local mock mode for development without API calls
- Single-file frontend chat UI served by the backend
- Session-based conversation history
- Input validation and graceful API error handling
- Auto-scroll, typing state, disabled send button, FAQ chips, and character counter

## Tech Stack

| Layer | Technology |
| --- | --- |
| Backend | Node.js, TypeScript, Express |
| Frontend | Self-contained HTML, CSS, JavaScript |
| Database | SQLite via `better-sqlite3` |
| LLM | Gemini API by default, Anthropic optional |
| Config | `dotenv` |
| Build | `ts-node` for development, `tsc` for production |

## Project Structure

```text
AI CHAT/
├── backend/
│   ├── src/
│   │   ├── middleware/
│   │   │   └── validate.ts
│   │   ├── routes/
│   │   │   └── chat.ts
│   │   ├── services/
│   │   │   ├── db.ts
│   │   │   └── llm.ts
│   │   ├── server.ts
│   │   └── types.ts
│   ├── data/
│   │   └── novamart.sqlite
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   └── index.html
├── .gitignore
└── README.md
```

## Architecture

```text
User Browser
    |
    | opens http://localhost:3001/
    v
Express server serves frontend/index.html
    |
    | POST /chat/message
    v
Chat route validates input
    |
    +--> SQLite stores conversation and messages
    |
    +--> LLM service calls Gemini, Anthropic, or mock mode
    |
    v
Frontend renders AI reply and stores sessionId in localStorage
```

## Quick Start

Run these commands from PowerShell.

```powershell
cd "C:\Users\saiya\Desktop\AI CHAT\backend"
npm install
Copy-Item .env.example .env
notepad .env
```

For the current real-LLM setup, use Gemini mode in `backend/.env`:

```env
LLM_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
PORT=3001
```

Then start the app:

```powershell
npm run dev
```

Open this URL:

```text
http://localhost:3001/
```

That single URL serves the frontend and talks to the backend API on the same port.

## Running The Backend

The backend lives in `backend/`.

Install dependencies:

```powershell
cd "C:\Users\saiya\Desktop\AI CHAT\backend"
npm install
```

Run in development mode:

```powershell
npm run dev
```

Build for production:

```powershell
npm run build
```

Run the compiled production build:

```powershell
npm start
```

Backend URL:

```text
http://localhost:3001
```

Health check:

```text
http://localhost:3001/health
```

## Running The Frontend

The frontend lives in `frontend/index.html`.

You have two options:

### Recommended

Start the backend and open:

```text
http://localhost:3001/
```

The Express server serves the frontend automatically.

### Direct File Open

You can also open:

```text
C:\Users\saiya\Desktop\AI CHAT\frontend\index.html
```

This works because the frontend calls:

```text
http://localhost:3001
```

The backend must still be running for chat replies to work.

## Environment Variables

Create `backend/.env` from `backend/.env.example`.

### Gemini Mode

Use this for a real LLM API with Google's free testing tier.

```env
LLM_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
PORT=3001
```

Get a Gemini API key from Google AI Studio:

```text
https://aistudio.google.com
```

Keep the key only in `backend/.env`. Do not paste it into frontend code, GitHub, screenshots, or public messages.

### Mock Mode

Use this if you want zero API calls and zero cost while testing UI/backend behavior.

```env
LLM_PROVIDER=mock
PORT=3001
```

Mock mode answers from built-in NovaMart FAQ rules. It is useful for development, but the assignment asks for a real LLM API, so use Gemini mode for submission.

### Anthropic Mode

Optional Claude integration is also supported.

```env
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=your_anthropic_api_key_here
ANTHROPIC_MODEL=claude-sonnet-4-6
PORT=3001
```

Anthropic usually requires billing, so Gemini mode is the easier free-tier path.

## API Reference

### `GET /health`

Checks whether the backend is running.

Response:

```json
{
  "status": "ok",
  "timestamp": "2026-06-03T00:00:00.000Z"
}
```

### `POST /chat/message`

Sends a user message to the support agent.

Request:

```json
{
  "message": "What is your return policy?",
  "sessionId": "optional-existing-session-id"
}
```

Response:

```json
{
  "reply": "NovaMart offers a 30-day hassle-free return policy...",
  "sessionId": "generated-or-existing-session-id"
}
```

Behavior:

- Creates a new conversation when `sessionId` is omitted.
- Reuses an existing conversation when `sessionId` is provided.
- Creates a conversation transparently if an unknown `sessionId` is provided.
- Saves both user and AI messages to SQLite.
- Includes recent conversation history in LLM calls.

### `GET /chat/history/:sessionId`

Loads previous messages for a session.

Response:

```json
{
  "messages": [
    {
      "id": 1,
      "conversationId": "session-id",
      "sender": "user",
      "text": "Do you ship to USA?",
      "timestamp": "2026-06-03T00:00:00.000Z"
    },
    {
      "id": 2,
      "conversationId": "session-id",
      "sender": "ai",
      "text": "Yes, NovaMart ships to the USA.",
      "timestamp": "2026-06-03T00:00:01.000Z"
    }
  ],
  "sessionId": "session-id"
}
```

If the session does not exist, the endpoint returns:

```json
{
  "messages": [],
  "sessionId": "session-id"
}
```

## Robustness Features

- Empty messages are rejected on frontend and backend.
- Non-string messages return `400`.
- Messages longer than 2000 characters are truncated server-side.
- JSON payloads are limited to `10kb`.
- Invalid JSON returns a clean `400 Invalid JSON payload`.
- LLM timeout, auth, rate-limit, and generic failures return friendly user-safe messages.
- No stack traces are exposed to the frontend.
- User content is rendered with `textContent`, not `innerHTML`, to reduce XSS risk.
- Session history is restored from `localStorage`.
- The send button is disabled while a request is in flight.

## Database

SQLite data is stored in:

```text
backend/data/novamart.sqlite
```

Tables:

```sql
conversations (
  id TEXT PRIMARY KEY,
  createdAt TEXT NOT NULL
)

messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conversationId TEXT NOT NULL,
  sender TEXT NOT NULL CHECK(sender IN ('user', 'ai')),
  text TEXT NOT NULL,
  timestamp TEXT NOT NULL
)
```

The database file is ignored by Git.

## Test Commands

Start the backend first:

```powershell
cd "C:\Users\saiya\Desktop\AI CHAT\backend"
npm run dev
```

In another PowerShell window, run:

```powershell
curl.exe http://localhost:3001/health
```

```powershell
curl.exe -X POST http://localhost:3001/chat/message -H "Content-Type: application/json" -d "{\"message\":\"What is your return policy?\"}"
```

```powershell
curl.exe -X POST http://localhost:3001/chat/message -H "Content-Type: application/json" -d "{\"message\":\"Do you ship to USA?\",\"sessionId\":\"demo-session\"}"
```

```powershell
curl.exe http://localhost:3001/chat/history/demo-session
```

```powershell
curl.exe -X POST http://localhost:3001/chat/message -H "Content-Type: application/json" -d "{\"message\":\"   \"}"
```

Expected result for the last command:

```json
{
  "error": "Message cannot be empty"
}
```

## Troubleshooting

### I see `{"error":"Route not found"}`

Use:

```text
http://localhost:3001/
```

If that still happens, rebuild and restart:

```powershell
cd "C:\Users\saiya\Desktop\AI CHAT\backend"
npm run build
npm start
```

### Port `3001` is already in use

Find the process:

```powershell
netstat -ano | Select-String ':3001'
```

Stop it by process ID:

```powershell
Stop-Process -Id PROCESS_ID -Force
```

Then restart:

```powershell
npm run dev
```

### Gemini replies show a configuration error

Check `backend/.env`:

```env
LLM_PROVIDER=gemini
GEMINI_API_KEY=your_actual_key_here
GEMINI_MODEL=gemini-2.5-flash
PORT=3001
```

Restart the backend after changing `.env`.

### Frontend opens but messages do not send

Make sure the backend is running:

```powershell
curl.exe http://localhost:3001/health
```

If the health check fails, start the backend:

```powershell
cd "C:\Users\saiya\Desktop\AI CHAT\backend"
npm run dev
```

## Design Decisions

- SQLite was chosen because it is simple, portable, and enough for the take-home while preserving a real relational data model.
- The LLM integration is isolated in `backend/src/services/llm.ts`, so providers can be swapped without changing routes.
- The backend serves the frontend so reviewers only need one URL: `http://localhost:3001/`.
- Gemini is the recommended real provider because it has a free testing tier.
- Mock mode exists only to make development safe and cost-free.
- Conversation history is capped before sending to the LLM to control cost and latency.
- The UI is a single self-contained file to keep setup simple and avoid extra frontend build tooling.

## How To Extend

- Add more store knowledge in `backend/src/services/llm.ts`.
- Move the knowledge base to SQLite if you want editable FAQs.
- Add auth if sessions should belong to real users.
- Add streaming responses for a more realistic live-chat feel.
- Replace SQLite with PostgreSQL for production deployment.
- Add Redis for caching or rate limiting.

## Submission Notes

For the take-home submission, run the app in Gemini mode so it satisfies the real LLM API requirement.

Before sharing the project:

- Keep `backend/.env` private.
- Do not commit API keys.
- Include `.env.example`.
- Include this README.
- Confirm `npm run build` passes.
- Confirm `http://localhost:3001/` opens the chat UI.

