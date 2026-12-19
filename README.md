# Retail Sales BI Dashboard

A responsive business-intelligence dashboard built with vanilla HTML, CSS and
JavaScript — no frameworks, no build step, no CDN, no network calls. Charts are
hand-built inline SVG, and all aggregation logic lives in a pure, unit-tested
JavaScript module.

> **Demo note:** Open `index.html` directly in any modern browser — that is the
> runnable demo (no screenshots, nothing to install). All data is **fictional
> sample data**: 240 deterministically generated orders for 2025.

## Problem statement

Small retail teams often have order data in spreadsheets but no quick way to
answer "which region/category/month is driving revenue, and what is our average
order value?" This dashboard answers those questions interactively with
filters, KPI cards, charts and a sortable table — from a single static page.

## Key features

- KPI cards: total revenue, order count, average order value, top category, top region
- Working filters: region, category, month, and an inclusive from/to date range, plus reset
- SVG charts built in JS: bar chart (revenue by category), line chart (monthly
  trend), donut chart (revenue share by region) — all update with the filters
- Sortable orders table (click any column heading; up to 50 rows shown)
- Responsive layout for mobile, tablet and desktop
- Empty/invalid states handled (e.g. a "from" date after the "to" date)
- Aggregation logic in a pure module (`src/analytics.js`) tested with `node:test`

## Tech stack

- HTML5, CSS3 (grid + media queries), vanilla JavaScript (ES2020)
- Inline SVG charts (`src/charts.js`) — zero dependencies
- Node.js ≥ 18 only for running tests / regenerating sample data

## Installation & setup

No installation and no dependencies (`package.json` declares none).

```bash
# Run the demo: just open the file
open index.html            # macOS; on Linux: xdg-open index.html
# …or serve it (optional):
python3 -m http.server 8000   # then visit http://localhost:8000

# Run the tests
npm test                   # = node --test tests/*.test.js

# Regenerate the fictional sample dataset (deterministic, seed 42)
npm run generate-data      # = node scripts/generate-data.js
```

## Folder structure

```
retail-sales-bi-dashboard/
├── index.html              # dashboard page (open this)
├── css/styles.css          # responsive styling
├── src/
│   ├── analytics.js        # pure aggregation logic (browser + Node)
│   ├── charts.js           # SVG bar / line / donut builders
│   ├── app.js              # UI wiring: filters -> KPIs/charts/table
│   └── data.js             # embedded fictional sample orders (generated)
├── data/sample-orders.json # same sample data as JSON
├── scripts/generate-data.js# deterministic sample-data generator (seed 42)
├── tests/analytics.test.js # node:test suite
└── package.json
```

## "API" — analytics module

There is no server or external API. The reusable interface is
`src/analytics.js` (`window.RetailAnalytics` in the browser,
`require('./src/analytics.js')` in Node):

| Function | Description |
|---|---|
| `filterOrders(orders, {region, category, month, from, to})` | Filter orders; `'All'`/omitted = no filter |
| `totalRevenue(orders)` / `averageOrderValue(orders)` | Revenue total / mean (0 for empty input) |
| `groupBy(orders, 'region'\|'category'\|'channel'\|'segment')` | Revenue + order count per key, sorted desc |
| `monthlyTrend(orders)` | Chronological `YYYY-MM` revenue buckets |
| `kpis(orders)` | `{totalRevenue, orders, averageOrderValue, topCategory, topRegion}` |
| `topN(rows, n)`, `sortOrders(orders, field, 'asc'\|'desc')` | Top-N slice; non-mutating sort |
| `uniqueValues(orders, field)`, `uniqueMonths(orders)` | Filter-option helpers |

Invalid order rows are ignored; passing a non-array throws `TypeError`.

## Data schema

Each sample order: `id`, `date` (`YYYY-MM-DD`), `region`
(North/South/East/West/Central), `category`, `product`, `quantity`,
`unitPrice`, `revenue` (= quantity × unitPrice, in ₹), `channel`, `segment`.
There is no database — data is embedded so the page works from `file://`.

## Future improvements

- CSV upload / paste-your-own-data import
- Year-over-year comparison and growth indicators
- Export filtered view to CSV; print-friendly report view
- Connect to a real orders API behind the same analytics interface

## License

MIT — see [LICENSE](LICENSE). Copyright © 2026 Khushal Gehlot.
