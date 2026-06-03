import { randomUUID } from "crypto";
import { Router } from "express";
import { validateChatMessage } from "../middleware/validate";
import { createConversation, conversationExists, getMessages, saveMessage } from "../services/db";
import { generateReply } from "../services/llm";
import { ChatRequest, ChatResponse } from "../types";

const router = Router();
const MAX_SESSION_ID_LENGTH = 100;

function normalizeSessionId(sessionId: unknown): string {
  if (typeof sessionId !== "string") {
    return randomUUID();
  }

  const normalized = sessionId.trim();
  if (!normalized || normalized.length > MAX_SESSION_ID_LENGTH) {
    return randomUUID();
  }

  return normalized;
}

router.post("/message", validateChatMessage, async (req, res) => {
  const body = req.body as ChatRequest;
  const sessionId = normalizeSessionId(body.sessionId);

  try {
    if (!conversationExists(sessionId)) {
      createConversation(sessionId);
    }

    saveMessage(sessionId, "user", body.message);
    const history = getMessages(sessionId).map(({ sender, text }) => ({ sender, text }));
    const reply = await generateReply(history, body.message);
    saveMessage(sessionId, "ai", reply);

    const response: ChatResponse = { reply, sessionId };
    res.json(response);
  } catch (error) {
    console.error("Chat message route failed:", error);
    res.status(500).json({
      error: "Sorry, chat is unavailable right now. Please try again in a moment.",
      sessionId
    });
  }
});

router.get("/history/:sessionId", (req, res) => {
  const sessionId = req.params.sessionId;

  try {
    if (!conversationExists(sessionId)) {
      res.json({ messages: [], sessionId });
      return;
    }

    res.json({ messages: getMessages(sessionId), sessionId });
  } catch (error) {
    console.error("Chat history route failed:", error);
    res.status(500).json({ error: "Unable to load chat history", sessionId });
  }
});

export default router;
