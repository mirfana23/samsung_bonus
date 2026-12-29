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

## Live data

- `GET /api/price` (`site/api/price.js`): Samsung Electronics (005930) 1-week / 1-month / 2-month
  volume-weighted average of daily closes, finished trading days only, plus the 2026E consensus.
  Source: Naver Finance (unofficial endpoints, may break). Cached 10 minutes.
  If it fails, the page uses `stock_price.json` (a saved snapshot).
- `GET /api/news` (`site/api/news.js`): Naver news search through NAVER API HUB. Off until
  `NAVER_CLIENT_ID` and `NAVER_CLIENT_SECRET` are set in Vercel; the page then shows its saved list.
- Company-wide 2027E operating profit (FnGuide consensus, 2026/12/18) and the approximate 2028E
  figure (Hankyung, 2026/12/29) are saved in `index.html` and updated by hand. Table cells marked
  `†` are still FnGuide 2026/06/17.
- The memory / foundry / LSI profit scenarios are fixed values (2026/12/29) and do not update.
  Mid = company-wide forecast × DS share of released Q1–Q3 2026 operating profit (249.4 / 254.1),
  minus June foundry and LSI assumptions. 2028 assumes 650조 company-wide. See `SCENARIOS`.
- Tests: `node --test tests/*.test.js` from the repo root.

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
