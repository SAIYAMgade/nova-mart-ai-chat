# NovaMart AI Live Chat Agent

NovaMart AI Live Chat Agent is a full-stack take-home project for the Spur Founding Full-Stack Engineer assignment. It simulates a customer support live chat widget where a customer asks store-policy questions, the backend persists the conversation, calls a real LLM provider, and the frontend renders the AI support response.

The fictional store is **NovaMart**, an e-commerce store for electronics and lifestyle products.

## Features

- Live chat UI with user/AI message bubbles
- Enter-to-send and Shift+Enter multiline input
- Typing indicator while the request is in flight
- Disabled send button during active requests
- Character counter and long-message handling
- Conversation persistence in SQLite
- Session restore using `localStorage`
- Real LLM integration with Gemini API
- Optional Anthropic Claude provider
- Free mock provider for local testing without API cost
- Friendly error handling for invalid input and LLM/API failures

## Tech Stack

| Layer | Technology |
| --- | --- |
| Backend | Node.js, TypeScript, Express |
| Frontend | Single-file HTML/CSS/JavaScript |
| Database | SQLite with `better-sqlite3` |
| LLM | Gemini API, with optional Anthropic Claude support |
| Config | `dotenv` |
| Build | `ts-node` for dev, `tsc` for production |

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
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   └── index.html
├── .gitignore
└── README.md
```

## Architecture Overview

```text
Browser
  |
  | opens http://localhost:3001/
  v
Express server
  |
  +--> serves frontend/index.html
  |
  +--> POST /chat/message
          |
          +--> validate request body
          +--> create/load conversation
          +--> save user message in SQLite
          +--> load recent conversation history
          +--> call Gemini/Anthropic/mock LLM service
          +--> save AI response in SQLite
          +--> return { reply, sessionId }
```

### Backend Layers

- `server.ts`: Express app setup, CORS, JSON limit, static frontend serving, health route, error handlers.
- `routes/chat.ts`: API route layer for `POST /chat/message` and `GET /chat/history/:sessionId`.
- `middleware/validate.ts`: Input validation for empty, non-string, and overlong messages.
- `services/db.ts`: SQLite initialization and typed database helpers.
- `services/llm.ts`: Provider selection and all LLM-specific logic.
- `types.ts`: Shared TypeScript interfaces for messages, conversations, and chat payloads.

## How To Run Locally

### 1. Clone Or Open The Project

Open a terminal in the backend folder:

```powershell
cd "C:\Users\saiya\Desktop\AI CHAT\backend"
```

### 2. Install Dependencies

```powershell
npm install
```

### 3. Configure Environment Variables

Create a local `.env` file:

```powershell
Copy-Item .env.example .env
notepad .env
```

For the real LLM setup, use Gemini:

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

Do not commit `.env`. It contains secrets and is ignored by Git.

### 4. Start The Backend

```powershell
npm run dev
```

You should see the API start on port `3001`.

### 5. Open The Frontend

Open:

```text
http://localhost:3001/
```

The backend serves the frontend directly, so there is no separate frontend build step.

### 6. Test The App

Try messages like:

```text
What is your return policy?
Do you ship to USA?
What payment methods do you accept?
```

## Frontend Notes

The frontend is a self-contained file:

```text
frontend/index.html
```

It includes:

- HTML structure
- CSS styling
- JavaScript state management
- API calls to `http://localhost:3001`
- Message rendering
- Local session persistence

You can also open the file directly:

```text
C:\Users\saiya\Desktop\AI CHAT\frontend\index.html
```

However, the backend must still be running because the frontend sends chat requests to the API.

## Database Setup, Migration, And Seed

This project uses SQLite for simplicity. No external database installation is required.

The SQLite file is created automatically at runtime:

```text
backend/data/novamart.sqlite
```

### Migrations

There is no separate migration command. The database schema is created on startup inside:

```text
backend/src/services/db.ts
```

When the backend starts, it runs `CREATE TABLE IF NOT EXISTS` statements for:

```sql
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  createdAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conversationId TEXT NOT NULL,
  sender TEXT NOT NULL CHECK(sender IN ('user', 'ai')),
  text TEXT NOT NULL,
  timestamp TEXT NOT NULL,
  FOREIGN KEY (conversationId) REFERENCES conversations(id)
);
```

It also creates an index for faster message lookups by conversation.

### Seed Data

There is no database seed script because the assignment only needs store knowledge for the AI agent. NovaMart's FAQ/domain knowledge is seeded directly into the LLM system prompt in:

```text
backend/src/services/llm.ts
```

Seeded knowledge includes:

- Shipping policy
- Return/refund policy
- Warranty
- Support hours
- Payment methods
- Order tracking
- Popular products

This keeps the project simple and portable. If this were production, I would move this knowledge into a database table or retrieval layer.

## Environment Variables

### Required For Real LLM Mode

```env
LLM_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
PORT=3001
```

### Optional CORS Configuration

The backend serves the frontend from the same origin, so CORS is normally not needed for production. For local development, localhost is allowed automatically.

If you host the frontend separately, add allowed browser origins as a comma-separated list:

```env
ALLOWED_ORIGINS=https://your-frontend.example.com,https://another-preview.example.com
```

### Optional Mock Mode

Use this for zero-cost local testing:

```env
LLM_PROVIDER=mock
PORT=3001
```

Mock mode does not call any external API. It answers from local FAQ rules. This is useful for UI and backend testing, but the take-home requires a real LLM API, so Gemini mode is recommended for submission.

### Optional Anthropic Mode

```env
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=your_anthropic_api_key_here
ANTHROPIC_MODEL=claude-sonnet-4-6
PORT=3001
```

Anthropic support is included, but Gemini is the default recommendation because Google AI Studio has a free testing tier.

## LLM Notes

### Provider Used

The primary provider is **Google Gemini API**.

The selected model is:

```text
gemini-2.5-flash
```

### Prompting Strategy

The LLM service builds a system instruction that tells the model:

- It is Nova, a helpful support agent for NovaMart.
- It should answer clearly, concisely, and warmly.
- It should use the NovaMart knowledge base as source of truth.
- It should avoid inventing order-specific data.
- It should route account-specific or unknown questions to support.

The system prompt includes the hardcoded NovaMart knowledge base.

### Conversation History

The backend sends recent conversation history to the model so replies can be contextual.

To control cost and latency, history is capped to the last 20 messages:

```text
MAX_HISTORY_MESSAGES = 20
```

Model output is capped:

```text
MAX_TOKENS = 600
```

### Error Handling

LLM errors are caught and converted into user-friendly responses:

- Auth/config error
- Rate limits
- Network failures
- Timeouts
- Generic provider errors

The server logs details but does not expose stack traces to the frontend.

## API Reference

### `GET /health`

Returns backend status.

```json
{
  "status": "ok",
  "timestamp": "2026-06-03T00:00:00.000Z"
}
```

### `POST /chat/message`

Request:

```json
{
  "message": "What is your return policy?",
  "sessionId": "optional-session-id"
}
```

Response:

```json
{
  "reply": "NovaMart offers a 30-day hassle-free return policy...",
  "sessionId": "conversation-id"
}
```

Behavior:

- Creates a new conversation if `sessionId` is missing.
- Reuses an existing conversation if `sessionId` is valid.
- Creates a conversation transparently if the provided `sessionId` does not exist.
- Persists both user and AI messages.
- Returns a friendly error response instead of crashing.

### `GET /chat/history/:sessionId`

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
    }
  ],
  "sessionId": "session-id"
}
```

If the session does not exist:

```json
{
  "messages": [],
  "sessionId": "session-id"
}
```

## Test Commands

Start the backend first:

```powershell
cd "C:\Users\saiya\Desktop\AI CHAT\backend"
npm run dev
```

Then run:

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

Expected validation response:

```json
{
  "error": "Message cannot be empty"
}
```

## Robustness And Security

- Empty messages are blocked client-side and server-side.
- Non-string messages return `400`.
- Long messages are truncated to 2000 characters.
- JSON request body size is limited to `10kb`.
- Invalid JSON returns a clean `400`.
- LLM failures return friendly user-facing messages.
- Secrets are read from environment variables.
- `.env` is ignored by Git.
- User text is rendered using `textContent`, not `innerHTML`.
- No auth is included because the assignment does not require user accounts.

## Interesting Design Decisions

- **SQLite instead of Postgres:** SQLite keeps the take-home easy to run locally while still giving a real SQL persistence layer.
- **Single backend-served frontend:** Reviewers can open one URL, `http://localhost:3001/`, instead of running separate frontend and backend servers.
- **LLM service abstraction:** Provider logic lives in `services/llm.ts`, so Gemini, Anthropic, or mock mode can be swapped without changing the route layer.
- **Deployment-friendly API URL:** The browser uses `window.location.origin` when served over HTTP, so the same frontend works locally and on a hosted backend.
- **Prompt-based knowledge base:** The FAQ is hardcoded in the system prompt for speed and reliability in a small assignment.
- **Graceful fallback behavior:** Even if an LLM provider fails, the backend returns a clean response instead of crashing.
- **No framework frontend:** A self-contained HTML file avoids build complexity and keeps the demo portable.

## Trade-Offs

- The FAQ knowledge is hardcoded rather than editable through an admin interface.
- SQLite is great for a take-home but would be replaced with Postgres for production.
- The frontend is framework-free; SvelteKit would be better for a larger product.
- There is no authentication or user identity layer.
- There is no streaming response yet, so replies appear after the full LLM response returns.
- There is no observability stack beyond server logs.
- There is no rate limiting beyond request validation.

## If I Had More Time

- Add streaming LLM responses for a more natural live-chat feel.
- Add admin-editable FAQ content stored in the database.
- Add semantic retrieval for larger knowledge bases.
- Add user authentication and conversation ownership.
- Add rate limiting and abuse prevention.
- Add tests for routes, validation, database helpers, and LLM error handling.
- Add SvelteKit frontend with component-level structure.
- Add deployment config for Render or Railway.
- Add monitoring for LLM latency, errors, and token usage.
- Add handoff-to-human support workflows.

## Troubleshooting

### `{"error":"Route not found"}`

Open:

```text
http://localhost:3001/
```

If it still appears, rebuild and restart:

```powershell
cd "C:\Users\saiya\Desktop\AI CHAT\backend"
npm run build
npm start
```

### Port `3001` Is Already In Use

Find the process:

```powershell
netstat -ano | Select-String ':3001'
```

Stop it:

```powershell
Stop-Process -Id PROCESS_ID -Force
```

Restart:

```powershell
npm run dev
```

### Gemini Replies Show Configuration Error

Check `backend/.env`:

```env
LLM_PROVIDER=gemini
GEMINI_API_KEY=your_actual_key_here
GEMINI_MODEL=gemini-2.5-flash
PORT=3001
```

Restart the backend after changing `.env`.

## Submission Checklist

- `npm install` completes.
- `npm run build` passes.
- `npm run dev` starts the backend.
- `http://localhost:3001/` opens the chat UI.
- `POST /chat/message` returns an AI reply.
- `GET /chat/history/:sessionId` returns persisted history.
- `.env` is not committed.
- README explains local setup, DB setup, env vars, architecture, LLM notes, and trade-offs.
