import Anthropic from "@anthropic-ai/sdk";
import type { MessageParam } from "@anthropic-ai/sdk/resources/messages";
import { Sender } from "../types";

const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const LLM_PROVIDER = (process.env.LLM_PROVIDER || "mock").toLowerCase();
const MAX_HISTORY_MESSAGES = 20;
const MAX_TOKENS = 600;

const KNOWLEDGE_BASE = `
NOVAMART STORE KNOWLEDGE BASE
==============================

SHIPPING POLICY:
- Free standard shipping on orders over INR 999 or $15 USD
- Standard delivery: 5-7 business days
- Express delivery: 2-3 business days with an INR 199 or $5 fee
- We ship to India, USA, UK, Canada, Australia, UAE, and Singapore
- International orders may be subject to customs duties, paid by the customer
- Orders placed before 2 PM IST or EST ship the same day

RETURN & REFUND POLICY:
- 30-day hassle-free returns on all products
- Items must be unused and in original packaging
- Electronics have a 15-day return window; opened box is accepted if defective
- Refunds are processed within 5-7 business days to the original payment method
- Free return pickup for orders above INR 2000 or $30
- To initiate a return, email returns@novamart.com or use the Returns Portal

WARRANTY:
- All electronics include a minimum 1-year manufacturer warranty
- NovaMart extended warranty is available at checkout for 2 or 3 years
- Warranty claims: warranty@novamart.com

SUPPORT HOURS:
- Live chat: Monday-Saturday, 9 AM-9 PM IST
- Email support: support@novamart.com, with response within 24 hours
- Phone: +91-800-NOVA-MART, Monday-Friday, 10 AM-6 PM IST

PAYMENT:
- Accepted: Visa, Mastercard, UPI, PayPal, Apple Pay, Google Pay, EMI for 3, 6, or 12 months
- All transactions are encrypted with 256-bit SSL
- NovaMart does not store full card numbers

ORDER TRACKING:
- Track at novamart.com/track or via the confirmation email link
- Updates are sent by SMS and email

POPULAR PRODUCTS:
- NovaPods Pro wireless earbuds: INR 3,499
- LumiScreen 27 inch Monitor: INR 28,999
- SwiftKey Mechanical Keyboard: INR 6,499
- NovaCam HD Webcam: INR 4,299
`;

const SYSTEM_PROMPT = `
You are Nova, a helpful customer support agent for NovaMart, a fictional e-commerce store.
Answer clearly, concisely, and warmly.
Use plain text suitable for a live chat bubble. Do not use Markdown formatting like **bold**, tables, or headings.
Use the store knowledge base as your source of truth for policy questions.
If the customer asks for something outside the provided knowledge, say what you can help with and suggest contacting support@novamart.com.
Never invent order-specific information, tracking statuses, refunds, or account details.

${KNOWLEDGE_BASE}
`;

function toAnthropicRole(sender: Sender): "user" | "assistant" {
  return sender === "ai" ? "assistant" : "user";
}

function buildMessages(
  conversationHistory: { sender: Sender; text: string }[],
  userMessage: string
): MessageParam[] {
  const trimmedHistory = conversationHistory.slice(-MAX_HISTORY_MESSAGES);
  const messages = trimmedHistory.map((message) => ({
    role: toAnthropicRole(message.sender),
    content: message.text
  })) satisfies MessageParam[];

  const last = trimmedHistory[trimmedHistory.length - 1];
  if (!last || last.sender !== "user" || last.text !== userMessage) {
    messages.push({ role: "user", content: userMessage });
  }

  return messages;
}

function buildGeminiContents(
  conversationHistory: { sender: Sender; text: string }[],
  userMessage: string
) {
  const trimmedHistory = conversationHistory.slice(-MAX_HISTORY_MESSAGES);
  const contents = trimmedHistory.map((message) => ({
    role: message.sender === "ai" ? "model" : "user",
    parts: [{ text: message.text }]
  }));

  const last = trimmedHistory[trimmedHistory.length - 1];
  if (!last || last.sender !== "user" || last.text !== userMessage) {
    contents.push({ role: "user", parts: [{ text: userMessage }] });
  }

  return contents;
}

function friendlyError(error: unknown): string {
  const maybeError = error as { status?: number; statusCode?: number; code?: string; message?: string; name?: string };
  const status = maybeError.status ?? maybeError.statusCode;
  const code = String(maybeError.code ?? "").toLowerCase();
  const message = String(maybeError.message ?? "").toLowerCase();
  const name = String(maybeError.name ?? "").toLowerCase();

  if (status === 429) {
    return "We're experiencing high demand. Please wait a few seconds and try again.";
  }

  if (status === 401 || status === 403 || code.includes("auth")) {
    return "Service configuration error. Please contact support.";
  }

  if (
    code.includes("timeout") ||
    code.includes("network") ||
    name.includes("abort") ||
    message.includes("timeout") ||
    message.includes("network") ||
    message.includes("fetch failed")
  ) {
    return "I'm having trouble connecting right now. Please try again in a moment.";
  }

  return "Sorry, I couldn't process that request. Our team has been notified.";
}

async function generateGeminiReply(
  conversationHistory: { sender: Sender; text: string }[],
  userMessage: string
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

  if (!apiKey) {
    console.error("Missing GEMINI_API_KEY. Set it in backend/.env before using Gemini replies.");
    return "Service configuration error. Please contact support.";
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_PROMPT }]
          },
          contents: buildGeminiContents(conversationHistory, userMessage),
          generationConfig: {
            maxOutputTokens: MAX_TOKENS,
            temperature: 0.3
          }
        })
      }
    );

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      throw {
        status: response.status,
        message: errorText || response.statusText
      };
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const text = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("\n")
      .trim();

    return text || "I could not generate a useful answer this time. Please try again.";
  } catch (error) {
    console.error("Gemini API error:", error);
    return friendlyError(error);
  } finally {
    clearTimeout(timeout);
  }
}

function generateMockReply(userMessage: string): string {
  const message = userMessage.toLowerCase();

  if (message.includes("return") || message.includes("refund")) {
    return "NovaMart offers 30-day hassle-free returns on most products. Items should be unused and in original packaging. Electronics have a 15-day return window, and opened boxes are accepted if the item is defective. Refunds are processed to the original payment method within 5-7 business days.";
  }

  if (message.includes("ship") || message.includes("delivery") || message.includes("international") || message.includes("usa")) {
    return "Yes, NovaMart ships to India, USA, UK, Canada, Australia, UAE, and Singapore. Standard delivery takes 5-7 business days, and express delivery takes 2-3 business days for INR 199 or $5. Orders over INR 999 or $15 get free standard shipping.";
  }

  if (message.includes("payment") || message.includes("pay") || message.includes("upi") || message.includes("card") || message.includes("emi")) {
    return "NovaMart accepts Visa, Mastercard, UPI, PayPal, Apple Pay, Google Pay, and EMI plans for 3, 6, or 12 months. Transactions are encrypted with 256-bit SSL, and NovaMart does not store full card numbers.";
  }

  if (message.includes("warranty")) {
    return "All NovaMart electronics include at least a 1-year manufacturer warranty. You can also add a 2-year or 3-year NovaMart extended warranty at checkout. For warranty claims, contact warranty@novamart.com.";
  }

  if (message.includes("support") || message.includes("hours") || message.includes("phone") || message.includes("email")) {
    return "NovaMart live chat is available Monday-Saturday, 9 AM-9 PM IST. Email support is available at support@novamart.com with a response within 24 hours. Phone support is +91-800-NOVA-MART, Monday-Friday, 10 AM-6 PM IST.";
  }

  if (message.includes("track") || message.includes("order")) {
    return "You can track a NovaMart order at novamart.com/track or from the tracking link in your confirmation email. NovaMart also sends order updates by SMS and email.";
  }

  if (message.includes("product") || message.includes("price") || message.includes("novapods") || message.includes("monitor") || message.includes("keyboard") || message.includes("webcam")) {
    return "Popular NovaMart products include NovaPods Pro wireless earbuds for INR 3,499, LumiScreen 27 inch Monitor for INR 28,999, SwiftKey Mechanical Keyboard for INR 6,499, and NovaCam HD Webcam for INR 4,299.";
  }

  return "I can help with NovaMart shipping, returns, refunds, payments, warranty, order tracking, support hours, and popular products. For account-specific help, please contact support@novamart.com.";
}

export async function generateReply(
  conversationHistory: { sender: Sender; text: string }[],
  userMessage: string
): Promise<string> {
  if (LLM_PROVIDER === "mock") {
    return generateMockReply(userMessage);
  }

  if (LLM_PROVIDER === "gemini") {
    return generateGeminiReply(conversationHistory, userMessage);
  }

  if (LLM_PROVIDER !== "anthropic") {
    console.error(`Unsupported LLM_PROVIDER "${LLM_PROVIDER}". Use "gemini", "anthropic", or "mock".`);
    return "Service configuration error. Please contact support.";
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("Missing ANTHROPIC_API_KEY. Set it in backend/.env before using live AI replies.");
    return "Service configuration error. Please contact support.";
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  try {
    const response = await client.messages.create(
      {
        model: ANTHROPIC_MODEL,
        max_tokens: MAX_TOKENS,
        system: SYSTEM_PROMPT,
        messages: buildMessages(conversationHistory, userMessage)
      },
      { timeout: 20_000 }
    );

    const text = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("\n")
      .trim();

    return text || "I could not generate a useful answer this time. Please try again.";
  } catch (error) {
    console.error("Anthropic API error:", error);
    return friendlyError(error);
  }
}
