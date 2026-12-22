# terminalcv.com

My portfolio is a chat. Visitors ask an AI version of me about my projects,
experience, and certifications. Replies come from a model deployed on
Azure OpenAI (Microsoft Foundry).

```
browser ──POST /api/chat──▶ SWA managed Function ──api-key + /openai/v1/chat/completions──▶ Azure OpenAI deployment
   ▲      (SSE stream)        • rate limits, validation                                     • built-in content filters
   └──────────────────────────• adds system prompt
                               • hides the key & internal errors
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
api/src/{foundry,limits,prompt,sse,mock}.ts
scripts/                      ← copy-content, local API shim, OG image
public/staticwebapp.config.json ← routing, security headers / CSP, Node runtime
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

In mock mode, type `blocktest`, `filtertest`, `offtopictest`, or `errortest` to see the prompt-filtered, reply-filtered, off-topic, and error states.

**Against the real Azure OpenAI deployment:**

```bash
# create api/local.settings.json (gitignored) with the variables below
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
| `AZURE_OPENAI_ENDPOINT` | yes | Resource endpoint, e.g. `https://<resource>.openai.azure.com` |
| `AZURE_OPENAI_KEY` | yes | Key 1 or Key 2 from the resource's **Keys and Endpoint** page |
| `AZURE_OPENAI_DEPLOYMENT` | yes | Deployment name, e.g. `portfolio-chat` |
| `AZURE_OPENAI_REASONING_EFFORT` | no | For reasoning models only, e.g. `minimal` or `low`. Leave unset otherwise |
| `MAX_MESSAGE_CHARS` | no (1000) | Max characters per visitor message |
| `MAX_TURNS` | no (20) | Max visitor messages per chat |
| `RATE_LIMIT_PER_MINUTE` | no (5) | Per-IP requests per minute |
| `RATE_LIMIT_PER_HOUR` | no (30) | Per-IP requests per rolling hour |
| `RATE_LIMIT_PER_DAY` | no (60) | Per-IP requests per day (UTC) |
| `GLOBAL_LIMIT_PER_MINUTE` | no (6) | All visitors combined per minute. Sized for a 15K tokens-per-minute quota; raise both together |
| `GLOBAL_LIMIT_PER_DAY` | no (500) | All visitors combined per day. **This is the main cost cap.** |
| `OFF_TOPIC_STRIKES` | no (4) | Off-topic or filtered prompts per IP in 10 minutes before a pause |
| `OFF_TOPIC_COOLDOWN_MINUTES` | no (10) | How long that pause lasts |
| `MAX_OUTPUT_TOKENS` | no (500) | Reply length cap (`max_completion_tokens`; includes reasoning tokens on reasoning models) |
| `DISABLE_HTTP_STREAM` | no | `true` = send the reply in one piece instead of streaming |
| `MOCK_MODEL` | dev only | `true` + no `AZURE_OPENAI_ENDPOINT` = canned replies |

If you change `MAX_MESSAGE_CHARS` or `MAX_TURNS`, update `src/config/site.ts` to match.

## Azure OpenAI setup (one-time)

1. In the Foundry portal (ai.azure.com), create a project. This creates a Foundry / Azure OpenAI resource.
2. **Models + endpoints → Deploy model**: pick a small chat model, deployment type **Global Standard**
   (pay per token, no idle cost), name it `portfolio-chat`, and set a low tokens-per-minute limit.
3. Copy the endpoint and a key into the environment variables above.
4. Leave the default content filter on. A filtered prompt shows the visitor the "inbound" notice,
   and a filtered reply shows the "model" notice.

To rotate the key, switch the app setting to Key 2, then regenerate Key 1.

## Deploy

1. Portal → your Static Web App → **Overview → Manage deployment token** → copy it.
2. GitHub → repo **Settings → Secrets and variables → Actions** → add `AZURE_STATIC_WEB_APPS_API_TOKEN_YELLOW_SEA_0B2E5B110`
   (the name the workflow reads; it was created when the SWA was first linked to GitHub).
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

- **In the Function:** message length, turns per chat, per-IP per-minute, per-hour, and
  per-day limits, global per-minute and daily caps, request size, and a reply token cap. These are in-memory per instance:
  enough to stop casual abuse and cap spend, but not a hard guarantee.
- **Off-topic guardrail:** `prompts/system.md` tells the model to answer unrelated prompts with only
  `[OFF_TOPIC]`. The Function swaps that for a fixed redirect and counts a strike. Repeated strikes
  pause that IP without calling the model.
- **In Azure OpenAI:** the deployment's content filters block harmful prompts and replies, and its
  tokens-per-minute limit is a hard ceiling on throughput.
- **Recommended:** create an Azure budget with email alerts, for example $10/month with alerts at
  50/90/100% (Cost Management → Budgets), scoped to the resource group with the Azure OpenAI resource. Nothing alerts you today.

## Accessibility and performance

- Keyboard: Enter sends, Shift+Enter adds a new line, and every control is a focusable button or link.
- Screen readers: the portrait has alt text, and finished replies are announced through a polite
  live region (not token by token).
- `prefers-reduced-motion`: the portrait is a still frame with no animation loop, and the landing
  morph and typing dots are off.
- The canvas engine pre-renders glyphs into an atlas and redraws only changed cells. It pauses
  offscreen and in hidden tabs. With Chrome's CPU throttled 4×, a frame took 0.8 ms median and
  3.6 ms p95.
