# Gemini Portfolio Concierge Proxy

This Cloudflare Worker connects the static GitHub Pages portfolio to the **Gemini Interactions API** (`POST https://generativelanguage.googleapis.com/v1/interactions`) using `gemini-helium`, structured JSON responses, and stateful multi-turn follow-ups via `previous_interaction_id`.

Your `GEMINI_API_KEY` stays strictly in Cloudflare Worker secrets — never in `index.html`, `portfolio.js`, or git.

## Deploy in 3 steps

1. From `worker/`, store your Gemini API key as a Worker secret:

   ```bash
   npx wrangler secret put GEMINI_API_KEY
   ```

2. Deploy the Worker:

   ```bash
   npx wrangler deploy
   ```

3. Paste the deployed `https://...workers.dev` URL into `index.html`:

   ```html
   <meta name="concierge-endpoint" content="https://ajani-portfolio-concierge.<your-subdomain>.workers.dev">
   ```

Push to `main` and GitHub Pages will automatically switch the concierge from **Preview mode** to **Live · Powered by Gemini Helium**.

## Local testing

```bash
npx wrangler dev
```

Localhost origins (`http://localhost:*`, `http://127.0.0.1:*`) are automatically allowed by CORS in `concierge-worker.js`.
