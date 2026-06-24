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

## Language toggle (Korean / English)

A 🌐 button in the header (next to the dark/light toggle) switches the whole page
between Korean and English.

- **Default:** auto-detects the browser language (English UI for English browsers,
  otherwise Korean); your choice is then remembered in `localStorage`
  (`samsungBonus.lang`).
- **How it works:** an inline i18n layer at the end of `index.html` holds a Korean→English
  dictionary (~374 phrases). It translates static text on load and uses a `MutationObserver`
  to translate dynamically-rendered results (calculations, tables, charts) on the fly.
- **Numbers stay native:** Korean unit glyphs (`조 / 억 / 만원 / 주 / 개월`) are intentionally
  left unchanged in both languages, so figures keep the original layout and width.
- Anything not in the dictionary (e.g. number-only fragments) simply stays Korean.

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
