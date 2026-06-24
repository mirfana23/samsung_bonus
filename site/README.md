# Samsung 성과급 시뮬레이터 Pro — Clone (no chat)

Pixel-perfect clone of https://samsung-bonus.pages.dev/ with the **live chat** and
**comments** features removed. The original is a single self-contained static HTML
page (inline CSS/JS), so this clone is the real page with those features surgically
excised — not a rebuild.

## Run

```bash
python3 -m http.server 8765 --directory .
# open http://localhost:8765/
```

(Any static file server works; `stock_price.json` must sit next to `index.html`.)

## What was removed

- **Live chat widget** — floating `chatFab` button + `chatPopup` window, HTML + JS.
- **Comments board** — `cList`/`cPages` UI, comment delete modal, and its JS.
- **Supabase client** (`@supabase/supabase-js` CDN script) — only ever used by the two
  features above, so it was dropped.

Dead CSS rules for `#chatFab` / `#chatPopup` remain in the inline `<style>` blocks but
render nothing (the elements no longer exist in the DOM).

## What was kept

- Status / OPI dashboard, bonus calculator, PSU panel, news list, charts, formula guide.
- `stock_price.json` auto-load (PSU VWAP price) — JSON fetched from the origin and saved locally.

## Still present (not chat-related — remove if you want a fully standalone clone)

These point at the original author's accounts and make external calls:
Google Analytics (`G-PB5T1RP0XG`), Google AdSense (`ca-pub-4353419481289289`),
Vercel insights (`/_vercel/insights/script.js`, 404s here), Cloudflare beacon.
