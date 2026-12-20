# Nearby agent setup

## What an agent can do

An MCP-compatible agent can search public business listings, inspect a listing, and prepare a website proposal and owner message. The public server is read-only and currently contains a snapshot of 20 Đà Nẵng listings. It does not contact owners or send messages automatically.

Public endpoint:

```text
https://nearby-agent.wilk-6dc.workers.dev/mcp
```

Codex:

```bash
codex mcp add nearby-public --url https://nearby-agent.wilk-6dc.workers.dev/mcp
```

Claude Desktop (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "nearby-public": {
      "type": "http",
      "url": "https://nearby-agent.wilk-6dc.workers.dev/mcp"
    }
  }
}
```

Restart the client after editing its configuration. Ask the agent: `Find coffee businesses near Đà Nẵng without a website and prepare a proposal for one.`

The agent calls `search_businesses`, then `get_business`, then `create_proposal`. It must verify any observation about a business before presenting it as fact. The proposal is text for the user to review and send through their own email app.

## Authenticated agent access

The app endpoint is `https://nearby.wilk-6dc.workers.dev/api/mcp`. Alongside `search_businesses`, `get_business`, and `create_proposal`, it provides `research_business`, `generate_demo`, `draft_outreach`, and `submit_business`. Create a token after signing in at `/account` under **Connect an agent**. The token is shown once.

For live read-only discovery without a token, connect to `https://nearby.wilk-6dc.workers.dev/mcp` or visit `https://nearby.wilk-6dc.workers.dev/connect`.

```bash
codex mcp add nearby --url https://nearby.wilk-6dc.workers.dev/api/mcp --bearer-token-env-var NEARBY_MCP_TOKEN
```

Set `NEARBY_MCP_TOKEN` in the environment of the MCP client. Do not put the token in source control or share it publicly.

## Enable Google sign-in

The app already supports Google OAuth through Better Auth. Production currently needs the OAuth credentials and the app's authentication secret.

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create or select a project and configure the OAuth consent screen.
2. Create an OAuth client of type **Web application**.
3. Add this authorized redirect URI exactly:

   ```text
   https://nearby.wilk-6dc.workers.dev/api/auth/callback/google
   ```

4. For local development, also add `http://localhost:3000/api/auth/callback/google`.
5. Set the credentials on the app Worker. Keep the secret values out of chat, screenshots, and git.

   ```bash
   npx wrangler secret put GOOGLE_CLIENT_ID --name nearby-original
   npx wrangler secret put GOOGLE_CLIENT_SECRET --name nearby-original
   npx wrangler secret put BETTER_AUTH_SECRET --name nearby-original
   ```

   Generate a new `BETTER_AUTH_SECRET` with `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.

6. Redeploy the app after setting secrets. Google sign-in is enabled only when both OAuth values are present.

Email-code sign-in additionally needs `RESEND_API_KEY` and `EMAIL_FROM`. AI demo generation needs `OPENAI_API_KEY` and optionally `OPENAI_MODEL`. These are separate from Google OAuth.

## Production deployment

The app Worker is `nearby-original`; the public proxy is `nearby`. Apply migrations before deploying schema changes:

```bash
npx wrangler d1 migrations apply DB --remote
npm run build:cloudflare
npm run deploy:cloudflare
npx wrangler deploy --config cloudflare/nearby-proxy/wrangler.jsonc
```

The public read-only agent Worker is `nearby-agent`. Deploy it separately from `cloudflare/nearby-agent` when its code or bundled listings change.
