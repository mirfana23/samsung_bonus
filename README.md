# samsung_bonus

Pixel-perfect clone of [samsung-bonus.pages.dev](https://samsung-bonus.pages.dev/)
(**SAMSUNG 성과급 시뮬레이터 Pro** — a Samsung performance-bonus simulator) with the
**live chat** and **comments** features removed.

The original is a single self-contained static HTML page (inline CSS/JS), so this clone
is the real page with those features surgically excised — not a framework rebuild.

## Run

```bash
python3 -m http.server 8765 --directory site
# open http://localhost:8765/
```

Any static file server works; `stock_price.json` must sit next to `index.html`.

## Project structure

```
site/
  index.html        # the clone
  stock_price.json  # PSU VWAP price data (auto-loaded by the page)
  README.md         # detailed notes on what changed
```

## What was removed

- **Live chat widget** — floating chat button + popup window (HTML + JS).
- **Comments board** — comment list, pagination, and delete modal (HTML + JS).
- **Supabase client** — the `@supabase/supabase-js` CDN script, which only the two
  features above used.

Dead CSS rules for the chat elements remain but render nothing, since the elements no
longer exist in the DOM.

## What was kept

- Status / OPI dashboard, bonus calculator, PSU panel, news list, charts, formula guide.
- `stock_price.json` auto-load (PSU VWAP price), fetched from the origin and saved locally.

## Notes

The page still loads third-party scripts tied to the original author's accounts
(Google Analytics, Google AdSense, Vercel insights, Cloudflare beacon). They are not
chat-related and were left in place. Remove them for a fully standalone clone.

See [`site/README.md`](site/README.md) for full details.
