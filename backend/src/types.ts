export type Sender = "user" | "ai";

export interface Message {
  id: number;
  conversationId: string;
  sender: Sender;
  text: string;
  timestamp: string;
}

export interface Conversation {
  id: string;
  createdAt: string;
}

export interface ChatRequest {
  message: string;
  sessionId?: string;
}

export interface ChatResponse {
  reply: string;
  sessionId: string;
}

