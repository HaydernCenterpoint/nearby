# Buildathon integration verification

Verified locally on December 20, 2026 with Node.js v24.22.3 and npm 11.19.1. This branch integrates the feature branches for Nearby PRs #3, #4, and #5 onto the PR #2 branch, `capy/harden-website-demos-and`. It does not merge or deploy any existing pull request.

## Integrated behavior

- **Best first prospects:** optional deterministic 0–100 ranking with visible reason chips for listing website/hours signals, explicit non-chain metadata, and distance. Existing map order remains the default. Scores are triage heuristics, not business-quality or conversion predictions.
- **Interactive owner preview:** desktop/mobile inspection, expandable services, copy-link feedback, real call/map actions and a no-phone map fallback, plus an owner email draft containing the absolute preview URL. The speculative-concept disclaimer and `noindex, nofollow` remain in place.
- **Evidence-backed opportunity audit:** bounded static-HTML checks with source-linked observations and suggestions that can be applied to the editable proposal and owner message. The route validates every destination and redirect, caps response size/time, cancels unused response bodies, and pins Node connections to validated DNS answers without changing Host or TLS hostname verification.

No Nexus usage, live generated demo, production deployment, or dashboard submission is claimed by this document or inferred from the code.

## Runtime configuration

Local development requires Node.js 22 or newer, `npm install`, and a long random `BETTER_AUTH_SECRET` in `.env.local`. `npm run dev` applies local SQLite migrations before starting Next.js. Without an email provider, development sign-in codes print to the local terminal.

AI demo generation uses the existing server-side OpenAI configuration:

```bash
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4.1-mini
```

`OPENAI_API_KEY` is required for generation and must never be exposed to the browser or committed. `OPENAI_MODEL` is optional and defaults to `gpt-4.1-mini`; select a model available to the OpenAI project. The deterministic ranking, audit checks, owner-preview interactions, and test suites do not call OpenAI. Cloudflare also requires the documented D1 binding, `BETTER_AUTH_URL`, auth/email secrets, and any optional Google provider configuration.

## Commands and observed results

Run from the repository root on `capy/buildathon-integration-final`:

| Command | Result |
| --- | --- |
| `npm install` | Passed; dependencies up to date, 649 packages audited. npm reported four moderate dependency advisories and existing peer/install-script warnings. No audit fix or unrelated dependency upgrade was applied. |
| `npm run typecheck` | Passed; Next route types generated and `tsc --noEmit` exited 0. |
| `npm run lint` | Passed with no lint errors. |
| `npm test` | Passed; places, submissions, demos, editions, opportunity ranking, agent Worker, and site-audit suites all exited 0. The harness also printed `Places API request failed 403` while completing successfully. |
| `npm run test:opportunity` | Passed; weights, reason chips, unknown signals, distance tiers, and deterministic ordering. |
| `npm run test:audit` | Passed; findings/evidence, SSRF blocking, redirect checks, DNS pinning/deadline, failed-body cancellation, nested SVG parsing, response caps, failures, local-socket Host preservation, and API responses. |
| `npm run build` | Passed; optimized Next.js production build and static generation completed. The existing Better Auth default-secret warning printed three times and did not fail the build. |
| `PATH=/home/user/.capy/work/nearby-smoke-venv/bin:$PATH npm run test:ui` | Failed in the bundled script before feature coverage: a fresh en-US Chromium profile selected the US edition, while the script waited for the world/dawn scene without first selecting **Normal**. This is a smoke-harness initial-state assumption, not an integrated-feature assertion failure. |

A scratch copy of the browser script, outside the repository, selected **Normal** on fresh desktop and mobile pages before the existing assertions. `/home/user/.capy/work/nearby-smoke-venv/bin/python /home/user/.capy/work/nearby-smoke-normalized.py` then passed in 58.9 seconds: all editions and destination cards, background controls, auth validation, desktop map/filter/review/message/clipboard/draft persistence, mobile layouts and list/map toggle, reduced-motion fallback, and zero browser errors. Repository test code was not changed to hide the initial failure.

No paid API calls were made. Tests used bundled fixtures, local SQLite, a local HTTP socket, and Chromium. No credentials or private dashboard captures were added to the repository.

## Remaining submission and production blockers

1. **Nexus eligibility evidence is unverified.** This integration does not establish meaningful Fireworks Nexus usage, a served model, an agent/session receipt, or the required private Analytics → Usage and Savings screenshots. Those facts must come from the builder's actual account and work.
2. **The submitted feature set is not on `main`.** PRs #1 and #2 and the source/integration PRs remain separate review/merge decisions. This branch must not be treated as merged.
3. **Deployment parity is unknown.** No deployment was performed. The public Worker can lag this head; its exact commit, D1 migration state, runtime secrets, auth behavior, audit route, and proxy/app Worker parity still need verification after an authorized deploy.
4. **No live generated demo was verified.** A real authenticated run requires valid production auth and server-side OpenAI configuration. Existing tests do not prove that a real business input currently produces an accessible `/demo/[id]` result on the public deployment.
5. **Cloudflare runtime verification remains.** `npm run build` verifies the local Next.js build, not `build:cloudflare`, Workers preview, production D1, or deployed behavior.
6. **Submission artifacts remain external.** The human-narrated demo video, ≤180-character overview, builder/track/agent/model selections, Nexus task note and disclosures, social fields, private screenshots, readiness confirmation, and final dashboard submission were not completed here.
7. **Browser smoke harness needs an initial-edition fix separately.** The checked-in script should explicitly select **Normal** before waiting for the world scene if it is intended to run under a fresh en-US browser profile.

The repository README contains setup, provider, test, feature-limitation, and deployment details. Keep secrets and private Buildathon evidence out of git.
