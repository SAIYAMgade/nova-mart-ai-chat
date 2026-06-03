import { NextFunction, Request, Response } from "express";

const MAX_MESSAGE_LENGTH = 2000;

export function validateChatMessage(req: Request, res: Response, next: NextFunction): void {
  const { message } = req.body ?? {};

  if (typeof message !== "string") {
    res.status(400).json({ error: "Message must be a string" });
    return;
  }

  const trimmed = message.trim();
  if (!trimmed) {
    res.status(400).json({ error: "Message cannot be empty" });
    return;
  }

  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    console.warn(`Truncating overlong chat message from ${trimmed.length} to ${MAX_MESSAGE_LENGTH} chars.`);
    req.body.message = trimmed.slice(0, MAX_MESSAGE_LENGTH);
    next();
    return;
  }

  req.body.message = trimmed;
  next();
}

