# terminalcv.com

My portfolio is a chat. Visitors ask an AI version of me about my projects,
experience, and certifications. Every message goes through
[Aegis](https://github.com/ValdezGabe/aegis), the security gateway I built in
front of Azure OpenAI.

```
browser ──POST /api/chat──▶ SWA managed Function ──Entra token + /v1/chat──▶ Aegis ──▶ Azure OpenAI
   ▲      (SSE stream)        • rate limits, validation   (Container Apps)   • inbound guard (3 layers)
   └──────────────────────────• adds system prompt                          • outbound redaction / leak check
                               • hides secrets & internal reasons
```

- **Front end:** Vite, React 19, TypeScript, Tailwind v4. Animated ASCII portrait drawn on a single `<canvas>`.
- **API:** `/api/chat`, an Azure Static Web Apps managed Function (Node 20, TypeScript).
- **Hosting:** Azure Static Web Apps (Free), deployed by GitHub Actions on push to `main`.

## Layout

```
data/about.md                 ← the facts the bot knows (edit me)
prompts/system.md             ← persona + guardrails (edit me)
public/me.jpg                 ← your photo for the ASCII portrait (add me)
src/config/avatar.config.ts   ← portrait image, ramp, size, palette, motion
src/config/site.ts            ← links, suggested questions, client-side limits
src/avatar/                   ← sampler (photo → grid), canvas engine, React wrapper
src/chat/                     ← landing, chat view, composer, SSE client, markdown
api/src/functions/chat.ts     ← POST /api/chat
api/src/{aegis,limits,prompt,sse,mock}.ts
scripts/                      ← copy-content, local API shim, OG image
staticwebapp.config.json      ← routing, security headers / CSP, Node runtime
.github/workflows/            ← build + deploy
```

## Local development

Needs Node 20.19+ (22 recommended).

```bash
npm install
npm --prefix api install
```

**UI only, with mock replies** (no Azure needed). Run these in two terminals:

```bash
npm run dev:mock   # fake /api/chat on :7071
npm run dev        # http://localhost:5173 (proxies /api → :7071)
```

In mock mode, type `blocktest`, `leaktest`, or `errortest` to see the blocked, cut-off, and error states.

**Against the real Aegis gateway:**

```bash
cp api/local.settings.example.json api/local.settings.json   # fill in values (gitignored)
npm run dev:api:lite   # lightweight host, no Core Tools needed
# or: npm run dev:api  # real Functions host (needs Azure Functions Core Tools v4)
npm run dev
```

Other scripts: `npm run typecheck`, `npm run build`, `npm run og`.

## Environment variables

These are set on the Static Web App (Portal → your SWA → **Settings → Environment variables**, Production)
and locally in `api/local.settings.json`. **The browser never sees any of them.**

| Variable | Required | Purpose |
|---|---|---|
| `AEGIS_ENDPOINT` | yes | Aegis base URL, e.g. `https://aegis-gateway.<region>.azurecontainerapps.io` |
| `AEGIS_TENANT_ID` | yes | Entra tenant ID |
| `AEGIS_CLIENT_ID` | yes | Client ID of the **terminalcv-api** app registration (the caller) |
| `AEGIS_CLIENT_SECRET` | yes | Client secret for that registration |
| `AEGIS_SCOPE` | yes | `api://<aegis-app-client-id>/.default` |
| `MAX_MESSAGE_CHARS` | no (1000) | Max characters per visitor message |
| `MAX_TURNS` | no (20) | Max visitor messages per chat |
| `RATE_LIMIT_PER_MINUTE` | no (8) | Per-IP requests per minute |
| `RATE_LIMIT_PER_DAY` | no (60) | Per-IP requests per day (UTC) |
| `GLOBAL_LIMIT_PER_DAY` | no (500) | All visitors combined per day. **This is the main cost cap.** |
| `MAX_OUTPUT_TOKENS` | no (500) | Reply length cap sent to Aegis (Aegis also caps it) |
| `DISABLE_HTTP_STREAM` | no | `true` = send the reply in one piece instead of streaming |
| `AEGIS_MOCK` | dev only | `true` + no `AEGIS_ENDPOINT` = canned replies |

If you change `MAX_MESSAGE_CHARS` or `MAX_TURNS`, update `src/config/site.ts` to match.

## Aegis setup (one-time)

This site uses Aegis's `/v1/chat` endpoint, which is on the `portfolio-chat` branch of the
Aegis repo. That endpoint accepts a system prompt and chat history, streams SSE, and supports
`PII_ALLOWLIST`. Merge that branch and redeploy Aegis with these settings:

```bash
# reasoningEffort: use "minimal" for gpt-5-mini or another reasoning model; "" otherwise
az deployment group create ... \
  --parameters piiAllowlist=gabemakanavaldez@gmail.com \
               reasoningEffort=minimal \
               maxOutputTokens=800
```

Without `PII_ALLOWLIST`, Aegis redacts your contact email from every reply.

**Let this Function call Aegis (Entra client credentials):**

1. **Aegis's app registration** (the one used by the Container App's Authentication). Go to
   **Expose an API**, set the Application ID URI to `api://<aegis-client-id>`, and save.
2. **New app registration** `terminalcv-api`: single tenant, no redirect URI. Under
   **Certificates & secrets**, create a client secret and put it in `AEGIS_CLIENT_SECRET`.
   Its client ID goes in `AEGIS_CLIENT_ID`.
3. **Aegis Container App → Authentication → Microsoft provider → Edit:**
   - Allowed token audiences: `api://<aegis-client-id>`
   - Client application requirement: *Allow requests from specific client applications*, and add the `terminalcv-api` client ID
   - Identity requirement: *Allow requests from any identity* (or list the `terminalcv-api` service principal's object ID)
   - Unauthenticated requests: **HTTP 401**, not a redirect
4. `AEGIS_SCOPE` = `api://<aegis-client-id>/.default`

If you get 401s, decode the token at jwt.ms. The `aud` must match an allowed audience. The `iss`
should be `https://sts.windows.net/<tenant>/` (v1). If it's a v2 issuer, set
`accessTokenAcceptedVersion` in the Aegis app manifest to match the auth settings' issuer.

**Cold starts:** Aegis runs with `minReplicas: 0`, so the first request after idle has to start
the container and load the classifier. The Function waits 40 s (SWA's limit is 45 s). If the
first message often fails, set `minReplicas: 1`. That costs money.

## Deploy

1. Portal → your Static Web App → **Overview → Manage deployment token** → copy it.
2. GitHub → repo **Settings → Secrets and variables → Actions** → add `AZURE_STATIC_WEB_APPS_API_TOKEN`.
3. Add the environment variables above to the SWA.
4. If the SWA was linked to an older pipeline, disconnect or delete it so two pipelines don't race.
5. Push to `main`, or run the workflow manually. The custom domain `terminalcv.com` stays bound
   to the SWA resource, so nothing changes there.

The workflow builds the site, copies `data/about.md` and `prompts/system.md` into `api/content/`,
compiles the API, and uploads both with `skip_*_build` so Oryx doesn't rebuild them.

## Changing the avatar

1. Put your photo at `public/me.jpg`, or use any filename and change `src` in
   `src/config/avatar.config.ts`. A head-and-shoulders crop with the face centered and a plain or
   dark background works best.
2. Open `http://localhost:5173/?avatar=debug`. The mouth/jaw box lights up. Adjust `mouth` in the
   config until it covers your mouth and chin.
3. Tune `tone` (contrast, gamma, cutoff, vignette, invert), `ramp`, `cols`, `palette`, and `motion`.
   Each option is commented in the config file. Set `frameAspect` near your photo's aspect ratio.
4. Run `npm run og` with `npm run dev` running to regenerate `public/og-image.png` for link previews.

If `me.jpg` is missing, a generic silhouette (`public/avatar-placeholder.svg`) is used.

## Editing what the bot says

- `data/about.md` holds the only facts the bot has. HTML comments and any line containing `TODO`
  are stripped before the model sees the file, so unfinished items read as unknown and the bot
  says it isn't sure. Items marked `<!-- verify -->` came from the old site; check them.
- `prompts/system.md` holds the voice, scope, off-limits topics, and injection rules. `{{ABOUT}}`
  is replaced with the profile and `{{TODAY}}` with the date.
- Both are bundled at build time, so changes ship on the next deploy.

## Abuse and cost controls

- **In the Function:** message length, turns per chat, per-IP per-minute and per-day limits, a
  global daily cap, request size, and a reply token cap. These are in-memory per instance:
  enough to stop casual abuse and cap spend, but not a hard guarantee.
- **In Aegis:** prompt injection is blocked in three layers before the model is called, PII is
  redacted, and a reply that looks like an instruction leak is cut off mid-stream.
- **Recommended:** create an Azure budget with email alerts, for example $10/month with alerts at
  50/90/100% (Cost Management → Budgets), scoped to the resource group with Azure OpenAI and
  Content Safety. Nothing alerts you today.

## Accessibility and performance

- Keyboard: Enter sends, Shift+Enter adds a new line, and every control is a focusable button or link.
- Screen readers: the portrait has alt text, and finished replies are announced through a polite
  live region (not token by token).
- `prefers-reduced-motion`: the portrait is a still frame with no animation loop, and the landing
  morph and typing dots are off.
- The canvas engine pre-renders glyphs into an atlas and redraws only changed cells. It pauses
  offscreen and in hidden tabs. With Chrome's CPU throttled 4×, a frame took 0.8 ms median and
  3.6 ms p95.
