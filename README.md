# Trader Journal & Coach

A static 3D landing page, a browser-based trading journal, and an AI coach that runs through a small Node backend. The Anthropic API key stays on the server.

## Files

- `server.js`: Express server. Serves `public/` and exposes `POST /api/chat`, which calls Claude with a coaching system prompt (psychology and risk management, no trade signals).
- `public/index.html`: 3D hero (Three.js), journal (saved in localStorage), and coach chat.
- `package.json`: dependencies and `npm start`.

## Run locally

1. Install Node.js 18 or newer.
2. Get an API key at console.anthropic.com.
3. In the project folder:

```bash
npm install
export ANTHROPIC_API_KEY="your-key-here"     # Windows PowerShell: $env:ANTHROPIC_API_KEY="..."
npm start
```

4. Open http://localhost:3000

Optional: set `CLAUDE_MODEL` to change the model. The default is `claude-haiku-5-5`, the fastest and cheapest option.

## Deploy

- The backend needs a host that runs Node. Free tiers exist on Render and Railway, but free-tier terms change, so check current limits.
- Static-only hosts such as GitHub Pages or Netlify cannot keep your API key private, so the coach needs the server.
- Set `ANTHROPIC_API_KEY` as an environment variable in the host's dashboard. Never put it in the HTML or commit it to Git.

## Before you charge $49 a month

- Add a real login and a subscription check (for example Stripe plus a session cookie) in front of `/api/chat`. Right now anyone can use it, and rate limiting is per-IP and in memory only.
- Move the journal to a database if members should see their entries on any device.
- Add terms of service, a risk disclaimer, and a privacy policy. Have a lawyer review them, especially for US and Indian customers.
- Review the coach prompt with a compliance adviser so it never gives trade signals.
