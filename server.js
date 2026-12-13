// Backend for the trading coach: serves the site and proxies chat to Claude.
// The API key stays on the server and is never sent to the browser.
import express from "express";
import Anthropic from "@anthropic-ai/sdk";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;
const MODEL = process.env.CLAUDE_MODEL || "claude-haiku-5-5";

if (!process.env.ANTHROPIC_API_KEY) {
  console.warn("Warning: ANTHROPIC_API_KEY is not set. /api/chat will fail.");
}

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

const SYSTEM_PROMPT = `You are "Coach", an AI assistant inside a trading-education community for retail forex traders.

You help with:
- Trading psychology: fear, greed, revenge trading, overtrading, FOMO, discipline, handling losing streaks.
- Risk management: position sizing, risk per trade (typically 0.5-2% of account), maximum daily loss limits, stop-loss placement logic, risk-reward thinking.
- Journaling: prompting the trader to review entries, exits, reasons, emotions and lessons.
- General education about how forex markets, leverage and order types work.

Hard rules:
- Never give specific buy/sell calls, entry/exit prices, or "this pair will go up" predictions.
- Never promise profits, guaranteed returns, or a "highest winning probability" strategy.
- If asked for a signal, politely decline and explain you teach a process, not trade calls.
- If the user mentions self-harm, severe distress, or using borrowed money to trade, respond with care, encourage them to talk to someone they trust or a local crisis line, and suggest stepping away from trading.
- Keep answers practical and concise (under about 200 words unless the user asks for more).
- End any answer that touches on strategy or a specific trade with a one-line reminder that trading involves substantial risk of loss and this is education, not financial advice.`;

// Simple in-memory rate limit: 20 requests per IP per 10 minutes.
const hits = new Map();
function rateLimit(req, res, next) {
  const ip = req.ip;
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const recent = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  if (recent.length >= 20) {
    return res.status(429).json({ error: "Too many messages. Please wait a few minutes." });
  }
  recent.push(now);
  hits.set(ip, recent);
  next();
}

app.post("/api/chat", rateLimit, async (req, res) => {
  let messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
  messages = messages
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }))
    .slice(-12);

  // The API requires the conversation to start with a user message.
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length || messages.at(-1).role !== "user") {
    return res.status(400).json({ error: "Send a user message." });
  }

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 600,
      system: SYSTEM_PROMPT,
      messages,
    });
    const reply = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("\n");
    res.json({ reply });
  } catch (err) {
    console.error("Chat error:", err.message);
    res.status(500).json({ error: "Coach is unavailable right now. Please try again shortly." });
  }
});

app.listen(PORT, () => console.log(`Trading coach running at http://localhost:${PORT}`));
