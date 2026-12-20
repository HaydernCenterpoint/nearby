# Nearby

Find local businesses, prioritize prospects with explainable listing signals, audit an existing website, plan a first site, and prepare an interactive preview and proposal for the owner.

## Illustrated motion editions

The landing page, sign-in, account, and map share multiple regional art directions. Choosing an edition changes the language, color tokens, typography, illustrated scene, motion motifs, and destination cards together. Examples include:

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

**Deployment parity is not established by this branch.** The integrated branch has not been merged or deployed, and the public Worker may be running an older revision. Production D1 migration state, runtime secrets, authenticated sign-in, a real generated demo, and the live audit path must be verified against the exact deployed commit before recording or submitting a demo. See [docs/buildathon.md](docs/buildathon.md) for local verification and remaining submission blockers.

## Enable real email and Google sign-in

**Email:** Create a [Resend](https://resend.com) account, verify a sending domain, then set `RESEND_API_KEY` and `EMAIL_FROM` in `.env.local`. Until a domain is verified, Resend's `onboarding@resend.dev` sender only delivers to the account owner's address.

**Google:** In Google Cloud Console, create a Web OAuth client under APIs and Services > Credentials. Add `http://localhost:3000/api/auth/callback/google` as an authorized redirect URI. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, then restart the server. Use your production URL as `BETTER_AUTH_URL` and add its matching callback URI when you deploy.

Google and email sign-in use the same account when their verified email addresses match. Use HTTPS in production.

## Find a business and prepare a proposal

1. Open [the map](http://localhost:3000/map). It starts with the last position you searched around, or with the city Cloudflare infers from your network, and lists the businesses around it. With neither it shows 20 selected Đà Nẵng listings. Choose **Near me** on localhost or HTTPS for your exact position, enter an area and press **Search**, or move the map and choose **Search this area**. The radius selector beside the result count searches 1, 3, 5, or 10 km.
2. Filter the results by business type, name or website status. The default preserves the map's existing order; optional distance and **Best first prospects** sorts are also available. Best first uses a transparent 0–100 triage score: no listed website +40, no listed hours +20, an explicit non-chain tag +15, and up to +25 for proximity. Reason chips explain each score. These are listing signals, not proof that a business lacks a website or hours, has independent ownership, or will convert. Check with the business before offering a new site.
3. Open a row or pin. Visit the linked site, or choose **Audit site** for a bounded static-HTML check. The audit separates observed evidence from suggested improvements across HTTPS, viewport metadata, title/description, click-to-call, opening hours, and menu/services/pricing links. **Use in proposal** copies a selected observation and source URL into the editable brief and owner message. Manual observation remains available.
4. Write or edit your observation and suggested improvement. **Copy brief** prepares a prompt for a separate design review in chat. **Print proposal** supports Save as PDF in the browser. Edit the introduction and use **Copy message** or **Open email app**. Send from your own email app. Drafts stay in memory while the map is open.

The default map uses Leaflet and [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the ODbL. `src/lib/da-nang.json` is a selection from the December 14, 2026 extract. Typed areas use Nominatim. Browser coordinates are rounded to three decimals for location searches. The [regional Overpass service](https://ovp.dresel.systems/) returns up to 300 nearby shops, services and offices within the selected radius, 1 km by default. When unavailable, a bounded Nominatim search returns a smaller set for the current query or category, defaulting to restaurants. The app labels limited results. Public endpoints suit low-volume local testing. Follow the [tile policy](https://operations.osmfoundation.org/policies/tiles/) and [Nominatim policy](https://operations.osmfoundation.org/policies/nominatim/) when choosing production providers.

Run `npm run test:places` for the offline place search and proposal checks, and `npm run test:opportunity` for deterministic prospect-ranking checks.

## Website opportunity audit

`POST /api/audit` accepts one public HTTP(S) URL and fetches at most one HTML page plus three manually validated redirects. It sends no cookies or authorization headers, rejects URL credentials and private/local/reserved destinations, limits responses to 512 KiB, applies a 10-second overall deadline, and rate-limits clients to 8 audits per minute. On Node.js, each outbound connection is pinned to the DNS addresses validated for that hop while retaining the original hostname for Host and TLS verification. Cloudflare uses its native fetch path and the existing `global_fetch_strictly_public` deployment guard.

The audit examines only fetched static HTML. It is not a rendered-browser, accessibility, or mobile-usability audit, and it cannot see content added only by JavaScript. Negative findings describe the fetched bytes (or labelled truncated prefix), not the whole site. JavaScript-only, non-HTML, unreachable, and oversized responses have explicit error or partial-result behavior. Finding copy is English even when the surrounding edition uses another language.

Run `npm run test:audit` for offline fixtures and security regressions covering destination validation, redirect revalidation, DNS pinning and deadlines, response cleanup, parsing, byte caps, and API responses. The tests use local fixtures and a local socket; they do not audit a live business or call a paid API.

## Add a missing business

Signed-in users can choose **Add a business** on the map or open `/submit`. Enter the name, category, coordinates, and optional address, website, and phone. The browser can fill coordinates from the current location. New listings appear on the map and in agent search with a **Community submitted** label, and the account page lists each user's submissions.

Submissions are validated on the client and server. The server rejects invalid coordinates, unsafe website protocols, malformed phone numbers, and duplicate names at the same location. New listings are published immediately; moderation is not included yet.

## Generate a website demo and contact the owner

The main loop is on the home page and map. Sign in, choose **Find a business**, open a listing, add an observation, and choose **Generate a website demo**. The server sends the listing details from the browser and the observation to OpenAI with a strict structured-output prompt. The result is saved to SQLite locally or Cloudflare D1 in production and opens at `/demo/[id]` as a public, clearly marked speculative concept.

Only signed-in users can generate demos, and each account can create 5 per minute and 30 per day. A slot is reserved before OpenAI is called, so parallel requests and deleted demos do not raise the limits, and an attempt that fails after its slot is reserved still counts. Every demo is linked to the account that created it. The account page lists your demos and can delete them, and demo pages tell search engines not to index them.

The language selector beside the button sets the language of the demo page and the owner email. It defaults to the active edition, which follows the browser language until you choose one.

The demo is rendered from plain structured fields, so it can never inject generated HTML or scripts. The prompt forbids inventing prices, awards, years in business, staff, testimonials, or menu items. The same result includes an owner email subject and body. **Open email app** opens a `mailto:` draft with the public demo link; the user sends it from their own email client.

The public preview includes desktop/mobile inspection, expandable service details, copy-link feedback, and persistent call/directions actions using the saved listing's phone and address. Without a phone it offers the map fallback instead of a broken call link. The independent-concept disclaimer and `noindex, nofollow` remain visible. These interactions do not add booking, payments, owner approval, another model call, or a database table. Owner-email drafts depend on a configured mail client and are unaddressed when no owner email is saved; saved contact details are not independently re-verified.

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

The authenticated endpoint provides four tools:

- `search_businesses` finds listings by name, category, address, and website status.
- `get_business` returns full public details for one listing.
- `create_proposal` prepares a website brief, subject line, and owner message using the existing proposal generator.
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

Local development uses SQLite on the local filesystem. The Cloudflare deployment uses D1 for auth, submissions, demos, and agent tokens. Add bot protection, per-inbox and per-IP email throttling, and a privacy policy before opening public sign-up.

```bash
npm install
npm run typecheck
npm run lint
npm test
npm run test:opportunity
npm run test:audit
npm run build
```

`npm test` includes place search, submissions, demos, editions, opportunity ranking, the agent Worker, and site-audit checks. The two focused commands rerun the new deterministic suites directly. Run `npm run build:cloudflare` separately when changing the Workers deployment; it is not a substitute for deploying and verifying production parity. The browser smoke check above covers the bundled UI without a paid model call.

## Not built yet

Business profiles, moderation queue, owner inbox, contracts, and payments.
