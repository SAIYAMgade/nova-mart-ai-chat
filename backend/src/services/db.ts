import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { Conversation, Message, Sender } from "../types";

const dataDir = path.resolve(process.env.DATA_DIR || path.join(__dirname, "../../data"));
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, "novamart.sqlite");
const db = new Database(dbPath);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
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

  CREATE INDEX IF NOT EXISTS idx_messages_conversation_timestamp
    ON messages(conversationId, timestamp);
`);

const insertConversation = db.prepare(`
  INSERT OR IGNORE INTO conversations (id, createdAt)
  VALUES (@id, @createdAt)
`);

const selectConversation = db.prepare(`
  SELECT id, createdAt
  FROM conversations
  WHERE id = ?
`);

const insertMessage = db.prepare(`
  INSERT INTO messages (conversationId, sender, text, timestamp)
  VALUES (@conversationId, @sender, @text, @timestamp)
`);

const selectMessages = db.prepare(`
  SELECT id, conversationId, sender, text, timestamp
  FROM messages
  WHERE conversationId = ?
  ORDER BY id ASC
`);

export function createConversation(id: string): void {
  insertConversation.run({ id, createdAt: new Date().toISOString() });
}

export function conversationExists(id: string): boolean {
  return Boolean(selectConversation.get(id) as Conversation | undefined);
}

export function saveMessage(conversationId: string, sender: Sender, text: string): void {
  insertMessage.run({
    conversationId,
    sender,
    text,
    timestamp: new Date().toISOString()
  });
}

export function getMessages(conversationId: string): Message[] {
  return selectMessages.all(conversationId) as Message[];
}

