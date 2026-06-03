# Deploy NovaMart Chat on Render

This app is one **Web Service**: Express serves the API and the `frontend/index.html` UI on the same URL.

## Before you deploy

1. Push this repo to **GitHub** (or GitLab/Bitbucket) using **your** Git account so commits appear on your profile only.
2. Have an API key ready if you want real AI replies:
   - **Gemini** (free tier available): [Google AI Studio](https://aistudio.google.com/apikey)
   - Or use `LLM_PROVIDER=mock` for demo replies with no API key.

## Option A — Manual setup (recommended first time)

### 1. Create a Render account

Go to [https://render.com](https://render.com) and sign up. Connect your Git provider when prompted.

### 2. New Web Service

1. Dashboard → **New +** → **Web Service**
2. Connect the repository that contains this project
3. Use these settings:

| Setting | Value |
| --- | --- |
| **Name** | `novamart-ai-chat` (or any name) |
| **Region** | Closest to your users |
| **Branch** | `main` (or your default branch) |
| **Root Directory** | `backend` |
| **Runtime** | Node |
| **Build Command** | `npm install && npm run build` |
| **Start Command** | `npm start` |

### 3. Instance type

- **Free** works for demos; the service sleeps after inactivity and cold-starts slowly.
- **Starter** ($7/mo) stays awake and is better for demos you share often.

### 4. Environment variables

In **Environment** → **Add Environment Variable**:

| Key | Value | Required |
| --- | --- | --- |
| `NODE_ENV` | `production` | Yes |
| `LLM_PROVIDER` | `mock`, `gemini`, or `anthropic` | Yes |
| `GEMINI_API_KEY` | Your key | Only if `LLM_PROVIDER=gemini` |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Optional |
| `ANTHROPIC_API_KEY` | Your key | Only if `LLM_PROVIDER=anthropic` |
| `ALLOWED_ORIGINS` | `https://your-custom-domain.com` | Only if you split frontend/API later |

Do **not** set `PORT` — Render injects it automatically.

### 5. Health check (optional but recommended)

Under **Advanced**:

- **Health Check Path**: `/health`

### 6. Deploy

Click **Create Web Service**. Wait for the build (`npm install && npm run build`) and start (`npm start`).

### 7. Open the site

When the deploy is **Live**, open the URL Render shows (e.g. `https://novamart-ai-chat.onrender.com`). You should see the chat UI; send a test message.

### 8. Verify

- Browser: chat UI loads
- `https://YOUR-SERVICE.onrender.com/health` → `{"status":"ok",...}`
- Send a chat message; with `mock` or a valid API key you get a reply

## Option B — Blueprint (`render.yaml`)

1. Commit and push `render.yaml` (with your Git user — not a bot account)
2. Render → **New +** → **Blueprint**
3. Select the repo; Render reads `render.yaml`
4. Add secret env vars (`GEMINI_API_KEY`, etc.) in the dashboard after creation

## Important notes

### SQLite data on Render

On the free plan, the filesystem is **ephemeral**: conversation history is **lost** on redeploy or restart. That is fine for a demo. For persistence, attach a [Render persistent disk](https://render.com/docs/disks) and set:

```env
DATA_DIR=/var/data
```

(Mount the disk at `/var/data` in the service settings.)

### GitHub contributions

Only commits made with **your** `user.name` / `user.email` (linked to your GitHub) count toward your contribution graph. Push deployment files yourself from your machine if you want them attributed to you.

### Custom domain

Render → your service → **Settings** → **Custom Domains**. If the frontend and API stay on one service, no extra CORS setup is needed.

## Docker deploy on Render

If your service shows **Runtime: Docker** and the build fails with:

`open Dockerfile: no such file or directory`

push the repo’s root **`Dockerfile`** (included in this project), then:

| Setting | Value |
| --- | --- |
| **Dockerfile Path** | `./Dockerfile` (repo root) |
| **Root Directory** | *(leave empty — use repo root)* |

Add the same environment variables as in the table above (`LLM_PROVIDER`, `GEMINI_API_KEY`, etc.).

**Alternative:** switch the service to **Node** (not Docker), set **Root Directory** to `backend`, and use the build/start commands from Option A — no Dockerfile required.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| `no such file or directory` for Dockerfile | Push `Dockerfile` to GitHub or switch runtime to Node |
| Build fails on `better-sqlite3` | Root Directory must be `backend` for Node; for Docker use root `Dockerfile` |
| Site loads but chat errors | `LLM_PROVIDER` and API keys; check **Logs** tab |
| 502 / not listening | Start command must be `npm start`; logs should show “NovaMart API running on port …” |
| Cold start slow (free) | First request after sleep can take 30–60s; normal on free tier |
