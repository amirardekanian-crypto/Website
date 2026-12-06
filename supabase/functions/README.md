# Supabase Edge Functions — source of truth

Until 2026-09-13 these functions existed **only as deployments**, so the code that creates
every athlete login lived nowhere in git. Each `index.ts` here is a copy of the deployed
source, retrieved with the Supabase MCP `get_edge_function`, and is what gets deployed from
now on.

| Function | Deployed version when committed | `verify_jwt` | What it does |
|---|---|---|---|
| `athlete-login` | v6 (deployed 2026-10-10: a create never resets an existing login, `create_many` skips them, revoke reports a failed delete or a failed read; a reset whose row write fails says so) | **false**, deliberately (the coach check is inside; see its header) | create / reset / create_many / revoke athlete logins; coach-only |
| `assess-login` | v3 (deployed 2026-10-10: a failed account read is a 500, not "no such login"; a failed row write after a ban or password change is reported) | **false**, deliberately (same coach check as athlete-login) | create / reset / revoke / restore logins for the tennis testing app (`/tennis-testing/app/`; its product page is `/tennis-testing/`); coach-only. Revoke bans, never deletes |
| `tps-login` | v4 (deployed 2026-10-11: the header comment no longer names the retired private repo; nothing else changed. v3, 2026-10-10: same fixes as assess-login v3) | **false**, deliberately (same coach check as athlete-login) | create / reset / revoke / restore logins for the Tennis Performance System course app (`/tennis/app/`); coach-only. Revoke bans, never deletes |
| `site-chat` | v17 (deployed 2026-12-06: the course also about 7,500,000 toman; v16 the same day: the Iran price about 7,500,000 toman; v15 the same day: In Iran on the English form opens the Farsi form. v14, 2026-12-01: AA Proof closed, the app section true to the app, reply times 6 h / 24 h, the course $25, competitions 3 days off plus a week; v13 was a platform version. v12, 2026-11-23: both apply forms ask where you live first, then show that price. v11 the same day: the Iran toman figure, about 6,700,000 a cycle; the Farsi RULES may say that one figure and still never work out another. v1 was 2026-10-17) | **false**, deliberately (visitors hold only the publishable key; it takes no identity, returns nothing private, and is fenced by an origin check, per-visitor and per-chat limits and a monthly spending cap) | the website chatbot: one visitor message in, Claude Haiku's answer out, the chat kept 90 days in `chat_conversations` / `chat_messages` (stage67). Its knowledge is `facts.ts`, GENERATED from `Content/CHATBOT-FACTS.md` by `python scripts/build_chat_facts.py` (pre-commit guard 21); deploy BOTH files. Secrets: `ANTHROPIC_API_KEY` (without it every answer is the WhatsApp fallback), optional `CHAT_MONTHLY_CAP_USD` (default 5) |
| `push-send` | **NOT DEPLOYED** (built 2026-10-19 with stage84, which is not applied either) | **false**, deliberately (the platform's check accepts the publishable key, which every visitor holds; the real check is a shared secret, `PUSH_CRON_SECRET`, in an `x-push-key` header — a service-role key is NOT used, because the cron command is stored in `cron.job` in plain text) | the two reminders on an athlete's phone. It decides NOTHING: `public.push_due()` (stage84) says who is due, which kind and in which words, and this carries it to Google or Apple and writes back with `push_done()` / `push_drop()`. `?dry=1` says what would go and sends nothing. The Web Push crypto is `webpush.ts`, hand-written against Web Crypto because there is no Deno here to try an import in, and proved in Node by `scripts/push/test_webpush.mjs` (26 checks: `http_ece` — a different implementation — opens everything it seals, and the VAPID signature verifies). Secrets: `VAPID_PUBLIC`, `VAPID_PRIVATE`, `VAPID_SUBJECT`, `PUSH_CRON_SECRET`. ⚠️ `VAPID_PUBLIC` must be the same key the apps subscribe with, or every push is refused 403 and nothing else looks wrong |

**Typed passwords (since 2026-09-15).** A single create, reset or restore can carry a `password`
that Amir typed in coach.html; without one, the function generates it (`athlete-login`'s
`create_many` always generates). Each function's `checkTyped()` and coach.html's `typedPassword()`
apply the same rule: 8-72 printable English characters, no spaces, not the username. Change them together.

## Rules
- **Edit here first, then deploy** with the Supabase MCP `deploy_edge_function`, keeping
  `verify_jwt` as listed above. Never edit a function in the dashboard: this copy would
  silently become a lie.
- **Before changing a function, check it still matches the deployment.** Fetch it with
  `get_edge_function` and diff against this file. If they differ, someone deployed without
  committing; reconcile first.
- **No secrets in these files.** Keys come from `Deno.env` (`SUPABASE_SERVICE_ROLE_KEY` etc.),
  which Supabase injects. The repo is public.
- `supabase/` is excluded from the Pages build (`_config.yml`), so none of this is served on
  the website. It is still readable on GitHub.
