# Nearby

Find local businesses, review a website or plan a first site, and prepare a proposal for the owner.

## Illustrated motion editions

The landing page, sign-in, account, and map share four regional art directions. Choosing an edition changes the language, color tokens, typography, illustrated scene, motion motifs, and destination cards together:

- **International:** Earth, Paris, and Kyoto with orbital routes, a traveling balloon, sky blue, coral, mint, and solar yellow.
- **English (UK):** London with river and traffic motion, lavender, coral, and golden yellow.
- **English (US):** New York with bold poster type, bridge traffic, geometric bursts, cobalt, cherry red, and golden yellow.
- **Deutsch:** Berlin with German copy, geometric modernist forms, signal blue, red, and warm yellow.

Every scene is drawn with inline SVG and animated with GSAP and CSS. The page uses no photographic imagery or remote video service. Its filmstrip selects scenes, and the transport supports previous, next, pause, and resume. Motion pauses offscreen and respects `prefers-reduced-motion`.

Until you pick one, the edition follows the browser's preferred languages and time zone.

## Run locally

Requires Node.js 22 or newer.

1. Install dependencies with `npm install`.
2. Create `.env.local` and set `BETTER_AUTH_SECRET` to a long random value. On Windows: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
3. Run `npm run dev` and open http://localhost:3000.

`npm run dev` creates the SQLite file at `data/app.db` automatically. Without a configured email provider, sign-in codes print in the terminal running the dev server. These codes and test accounts are for local use only.

## Live on Cloudflare Workers

The full Nearby app runs at **https://nearby.wilk-6dc.workers.dev/** with the same home page, map, sign-in, community submissions, account page, and authenticated MCP endpoint at `/api/mcp`. The read-only public agent Worker remains at `https://nearby-agent.wilk-6dc.workers.dev/mcp`.

The Workers deployment uses the OpenNext Cloudflare adapter and Cloudflare D1 database `nearby-main` for Better Auth tables, community submissions, website demos, and agent tokens. The `DB` binding is configured in `wrangler.jsonc`. Local development keeps the SQLite path.

Build and deploy with:

```bash
npm run build:cloudflare
npm run deploy:cloudflare
```

After building, run `npm run preview:cloudflare` to preview the Worker with local D1. The preview applies pending migrations from `migrations/` to local D1 first. Apply schema changes to production D1 with `npx wrangler d1 migrations apply DB --remote` before deploying.

The production app Worker is named `nearby-original`. The small proxy in `cloudflare/nearby-proxy` owns the public `nearby` name and forwards requests to the app. Deploy the app with `npm run deploy:cloudflare`, then deploy the proxy with `npx wrangler deploy --config cloudflare/nearby-proxy/wrangler.jsonc`. Keep both names when deploying.

The Cloudflare build disables Next.js Cache Components because OpenNext does not fully support them on Workers yet. `npm run build` still uses the original local configuration. Set `BETTER_AUTH_URL` to the public origin and configure Cloudflare secrets for `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, and optional Google credentials before relying on production sign-in.

## Enable real email and Google sign-in

**Email:** Create a [Resend](https://resend.com) account, verify a sending domain, then set `RESEND_API_KEY` and `EMAIL_FROM` in `.env.local`. Until a domain is verified, Resend's `onboarding@resend.dev` sender only delivers to the account owner's address.

**Google:** In Google Cloud Console, create a Web OAuth client under APIs and Services > Credentials. Add `http://localhost:3000/api/auth/callback/google` as an authorized redirect URI. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, then restart the server. Use your production URL as `BETTER_AUTH_URL` and add its matching callback URI when you deploy.

Google and email sign-in use the same account when their verified email addresses match. Use HTTPS in production.

## Find a business and prepare a proposal

1. Open [the map](http://localhost:3000/map). It starts with the last position you searched around, or with the city Cloudflare infers from your network, and lists the businesses around it. With neither it shows 20 selected Đà Nẵng listings. Choose **Near me** on localhost or HTTPS for your exact position, enter an area and press **Search**, or move the map and choose **Search this area**. The radius selector beside the result count searches 1, 3, 5, or 10 km.
2. Filter the results by business type, name or website status. OpenStreetMap results put listings without recognized brand or network tags first, sorted by distance within each group. These tags only approximate business size. A missing link means the listing has no recorded website. Check with the business before offering a new site.
3. Open a row or pin. Visit the linked site, write your observation and edit the suggested improvement. **Copy brief** prepares a prompt for a separate design review in chat. **Print proposal** supports Save as PDF in the browser.
4. Edit the introduction and use **Copy message** or **Open email app**. Send from your own email app. Drafts stay in memory while the map is open.

The default map uses Leaflet and [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the ODbL. `src/lib/da-nang.json` is a selection from the December 14, 2026 extract. Typed areas use Nominatim. Browser coordinates are rounded to three decimals for location searches. The [regional Overpass service](https://ovp.dresel.systems/) returns up to 300 nearby shops, services and offices within the selected radius, 1 km by default. When unavailable, a bounded Nominatim search returns a smaller set for the current query or category, defaulting to restaurants. The app labels limited results. Public endpoints suit low-volume local testing. Follow the [tile policy](https://operations.osmfoundation.org/policies/tiles/) and [Nominatim policy](https://operations.osmfoundation.org/policies/nominatim/) when choosing production providers.

Run `npm run test:places` for the offline place search and proposal checks.

## Add a missing business

Signed-in users can choose **Add a business** on the map or open `/submit`. Enter the name, category, coordinates, and optional address, website, and phone. The browser can fill coordinates from the current location. New listings appear on the map and in agent search with a **Community submitted** label, and the account page lists each user's submissions.

Submissions are validated on the client and server. The server rejects invalid coordinates, unsafe website protocols, malformed phone numbers, and duplicate names at the same location. New listings are published immediately; moderation is not included yet.

## Generate a website demo and contact the owner

The main loop is on the home page and map. Sign in, choose **Find a business**, open a listing, add an observation, and choose **Generate a website demo**. The server sends the listing details from the browser and the observation to OpenAI with a strict structured-output prompt. The result is saved to SQLite locally or Cloudflare D1 in production and opens at `/demo/[id]` as a public, clearly marked speculative concept.

Only signed-in users can generate demos, and each account can create 3 per minute and 10 per day by default (override with `DEMO_RATE_LIMIT_PER_MINUTE` and `DEMO_DAILY_LIMIT`). A slot is reserved before OpenAI is called, so parallel requests and deleted demos do not raise the limits, and an attempt that fails after its slot is reserved still counts. Every demo is linked to the account that created it. The account page lists your demos and can delete them, and demo pages tell search engines not to index them.

The language selector beside the button sets the language of the demo page and the owner email. It defaults to the active edition, which follows the browser language until you choose one.

The demo is rendered from plain structured fields, so it can never inject generated HTML or scripts. The prompt forbids inventing prices, awards, years in business, staff, testimonials, or menu items, and passes the business facts and user observation as JSON separate from the system instructions. Generating a demo requires signing in (`POST /api/demos` returns `401` when signed out), while `/demo/[id]` stays publicly viewable so owners can open shared links. Generation attempts are tracked per user in SQLite or D1 with default limits of 3 per minute and 10 per 24 hours (override with `DEMO_RATE_LIMIT_PER_MINUTE` and `DEMO_DAILY_LIMIT`). The same result includes an owner email subject and body. **Open email app** opens a `mailto:` draft with the public demo link; the user sends it from their own email client.

Set the server-side OpenAI key before generating demos:

```bash
# Local
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4.1-mini

# Cloudflare Workers
npx wrangler secret put OPENAI_API_KEY --name nearby-original
```

`OPENAI_MODEL` is optional. The default is `gpt-4.1-mini`; choose a model available to your OpenAI project. The key stays server-side and is never sent to the browser. Without it, the UI explains that AI demo generation is not connected yet.

## Agent plugin (MCP)

See [the agent setup guide](docs/agent-setup.md) for a working public connection, Google sign-in setup, and the authenticated workflow.

Nearby exposes a remote MCP server over Streamable HTTP using JSON-RPC 2.0. Sign in, open `/account`, and create a personal token under **Connect an agent**. Copy the client config or use the endpoint and token in any MCP-compatible client:

```json
{
  "mcpServers": {
    "nearby": {
      "url": "http://localhost:3000/api/mcp",
      "headers": { "Authorization": "Bearer YOUR_TOKEN" }
    }
  }
}
```

The app also serves a public read-only MCP endpoint at `/mcp` (live OpenStreetMap search, `get_business`, and `create_proposal`), setup guides at `/connect`, and machine-readable discovery at `/.well-known/mcp.json` and `/llms.txt`.

The authenticated endpoint at `/api/mcp` provides seven tools:

- `search_businesses` finds listings by name, category, address, and website status.
- `get_business` returns full public details for one listing.
- `research_business` inspects a business's public website and contact page for emails, phone numbers, social profile links, and key headings with source URLs.
- `create_proposal` prepares a website brief, subject line, and owner message using the existing proposal generator.
- `generate_demo` generates a speculative one-page preview under the token owner's demo quota (3 per minute, 10 per day by default).
- `draft_outreach` combines a listing, optional `research_business` report, and optional demo link into an outreach draft with the best channel and recipient.
- `submit_business` adds a missing business as the token owner, using the same validation and duplicate rules as the web form.

Tokens are shown once, stored as SHA-256 hashes, track their last use, and can be revoked from the account page. Set `BETTER_AUTH_URL` to the public app origin so the account page displays the production endpoint.

### Public read-only Cloudflare Worker

The standalone Worker in `cloudflare/nearby-agent` is deployed at `https://nearby-agent.wilk-6dc.workers.dev/mcp` with a read-only snapshot of the 20 bundled Đà Nẵng listings. It exposes `search_businesses`, `get_business`, and `create_proposal` without authentication or writes. Use it for demos and public discovery; use the authenticated app endpoint for user submissions and current community listings.

Opening the Worker URL in a browser shows setup instructions. MCP clients connect with `POST` JSON-RPC requests; browsers send `GET`, so the two requests receive different responses on the same endpoint.

Run the Worker checks with `npm run test:agent`. Rebuild its listing snapshot with `npm run build:data` inside `cloudflare/nearby-agent`, test locally with `npm run dev`, and deploy with `npm run deploy` after authenticating Wrangler.

### Repeatable browser smoke check

With the dev server running, install Python Playwright once and run the UI check:

```bash
python -m pip install playwright
python -m playwright install chromium
npm run test:ui
```

The check uses the bundled Đà Nẵng fixture, so it does not depend on a live place search or paid API. It covers all four editions and their imagery, clickable destination cards, background-player controls, sign-in rendering and validation, the themed 404, desktop filtering, business review, generated owner messages, clipboard exports, in-memory draft persistence, mobile layouts, and reduced-motion fallback. Screenshots are written to `.next/ui-smoke/`. Set `NEARBY_BASE_URL` to test another local server address; use `localhost` rather than `127.0.0.1` with the default Next.js development configuration.

## Optional Google Maps and Places search

Set all three values in `.env.local` and restart the dev server to use Google Maps and Places API (New).

1. **Server key:** In Google Cloud, enable billing and **Places API (New)**. Create an API key and restrict it to Places API (New). Save it as `GOOGLE_MAPS_SERVER_API_KEY`. It stays on the server.
2. **Browser key:** Enable **Maps JavaScript API**. Create a separate API key restricted to that API and to your website origins (`http://localhost:3000/*` for local development). Save it as `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`.
3. **Map ID:** In Google Maps Platform, create a Map ID with the JavaScript map type, vector rendering, and a light style. Save it as `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID`.

NEXT_PUBLIC values are visible in the browser, which is why the two keys have separate restrictions. Searches go through `/api/places/search` so the server key is never sent to visitors. Typed searches use Google Places Text Search with a 12 km bias when a location is known. “Near me” with no search words uses Google Places Nearby Search within the selected radius, 5 km by default. Each search returns up to 20 results. The route caps requests to 30 per minute per client; for production traffic, add bot protection and a durable rate limit in front of it.

Map search shows business name, category, address, website, phone, rating, open status, and hours. Results come from Google and may be incomplete. Businesses without a Google listing need the separate community-submission feature planned for Nearby.

## Before going live

Local development uses SQLite on the local filesystem. The Cloudflare deployment uses D1 for auth, submissions, demos, agent tokens, durable rate limits, and cached OpenStreetMap lookups. `/api/health`, `/api/research`, `/privacy`, and `/terms` are built in, and email OTP requests are rate-limited to 5 per minute per IP via D1/SQLite. Before opening public sign-up, set production secrets on `nearby-original`, add bot protection or an invite allowlist if needed, and move map tiles off the public OpenStreetMap tile server. Run `npm run lint`, `npm run typecheck`, and `npm test` for the checks that GitHub Actions runs on pushes to `main` and `codex/*` and on pull requests. Run `npm run build` and `npm run build:cloudflare` to check both builds.

## Not built yet

Business profiles, moderation queue, owner inbox, contracts, and payments.
