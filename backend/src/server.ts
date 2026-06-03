import cors from "cors";
import dotenv from "dotenv";
import express, { NextFunction, Request, Response } from "express";
import path from "path";

dotenv.config();

const chatRouter = require("./routes/chat").default;

const llmProvider = process.env.LLM_PROVIDER || "mock";

if (llmProvider === "anthropic" && !process.env.ANTHROPIC_API_KEY) {
  console.warn("Missing ANTHROPIC_API_KEY. The API will run, but LLM replies will return a friendly configuration error.");
}

if (llmProvider === "gemini" && !process.env.GEMINI_API_KEY && !process.env.GOOGLE_API_KEY) {
  console.warn("Missing GEMINI_API_KEY. The API will run, but LLM replies will return a friendly configuration error.");
}

const app = express();
const PORT = Number(process.env.PORT || 3001);
const frontendDir = path.resolve(__dirname, "../../frontend");
const allowedOrigins = new Set(
  (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
);

function isAllowedCorsOrigin(origin: string): boolean {
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    return true;
  }
  if (allowedOrigins.has(origin)) {
    return true;
  }
  try {
    const hostname = new URL(origin).hostname;
    if (hostname.endsWith(".onrender.com")) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || isAllowedCorsOrigin(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    }
  })
);
app.use(express.json({ limit: "10kb" }));

app.use("/chat", chatRouter);
app.use(express.static(frontendDir));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use((_req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Unhandled error:", err);

  if (err.type === "entity.parse.failed" || err.status === 400) {
    res.status(400).json({ error: "Invalid JSON payload" });
    return;
  }

  if (err.status === 413) {
    res.status(413).json({ error: "Request payload too large" });
    return;
  }

  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`NovaMart API running on port ${PORT} with ${llmProvider} replies`);
});
