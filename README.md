# tiny-time-ago

[![CI](https://github.com/joelalmy75-ux/tiny-time-ago/actions/workflows/ci.yml/badge.svg)](https://github.com/joelalmy75-ux/tiny-time-ago/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A tiny, zero-dependency relative time formatter and `<time-ago>` web component.
It turns dates into text like "5 minutes ago" or "in 2 days".

- **Zero dependencies.** One small ES module, about 6 KB unminified.
- **Uses `Intl.RelativeTimeFormat`.** It speaks the browser's language. It falls back to English when `Intl` is not available.
- **Progressive enhancement.** The text inside the tag shows until the script loads.
- **Auto-updates.** The element refreshes itself, and it refreshes faster for values under a minute.

## Install

From GitHub:

```bash
npm install github:joelalmy75-ux/tiny-time-ago
```

Or copy `src/index.js` into your project and import it.

## Use the element

```html
<script type="module" src="https://cdn.jsdelivr.net/gh/joelalmy75-ux/tiny-time-ago@main/src/index.js"></script>

<p>Deployed <time-ago datetime="2026-12-28T12:00:00Z">December 28, 2026</time-ago>.</p>
```

Importing the module registers the `<time-ago>` element in the browser.

### Attributes

| Attribute | Values | Default | What it does |
| --- | --- | --- | --- |
| `datetime` | Date string, for example `2026-12-28T12:00:00Z` | none | The date to show. Use a valid date string or timestamp. |
| `locale` | Language tag, for example `en`, `de`, `ja` | Runtime language | The language of the output. |
| `numeric` | `auto` or `always` | `auto` | `auto` gives words like "yesterday"; `always` gives "1 day ago". |
| `style` | `long`, `short`, or `narrow` | `long` | Output length: "5 minutes ago", "5 min. ago", or "5m ago". |
| `refresh` | Number of seconds | `30` | How often the element updates. The maximum is 60. Under one minute, it updates every second. |
| `title` | Any text | Absolute date | The tooltip. The element fills it with the absolute date if you do not set it. |

You can also call methods on the element:

```js
const el = document.querySelector("time-ago");
el.datetime = "2026-12-28T12:00:00Z";
el.update(); // renders now and starts the timer again
```

## Use the formatter only

```js
import { formatRelativeTime, relativeTimeParts } from "tiny-time-ago";

const now = Date.parse("2026-12-28T12:00:00Z");

formatRelativeTime("2026-12-28T11:55:00Z", { now, locale: "en" });
// "5 minutes ago"

formatRelativeTime("2026-12-28T12:10:00Z", { now, locale: "en", style: "short" });
// "in 10 min."

relativeTimeParts("2026-12-28T11:55:00Z", now);
// { value: -5, unit: "minute" }
```

### API

| Export | Returns | Notes |
| --- | --- | --- |
| `formatRelativeTime(date, options?)` | `string` | `options`: `now`, `locale`, `numeric`, `style`. Throws `TypeError` for an invalid date. |
| `relativeTimeParts(date, now?)` | `{ value, unit }` | `value` is negative for the past and positive for the future. |
| `formatAbsolute(date, locale?)` | `string` | A readable date for tooltips. Returns `""` for an invalid date. |
| `TimeAgoElement` | Class | The custom element class. |
| `defineTimeAgo(tagName?)` | `boolean` | Registers the element. Returns `false` in runtimes without DOM support. |

## Demo

Start a local server in the project folder, then open `demo.html`:

```bash
python3 -m http.server 8000
```

## Test

```bash
npm test
```

The tests use the built-in `node:test` runner. They need Node 18 or newer, and nothing else.

## How it rounds

- Under 45 seconds: seconds, for example "30 seconds ago".
- 45 seconds to 45 minutes: minutes.
- Then hours, days, weeks, months (30 days), and years (365 days).
- Times under 5 seconds ago show "now" when `numeric` is `auto`.

Dates in the future work too: "in 10 minutes".

## Browser support

Any browser with ES modules and custom elements (Chrome 67+, Firefox 63+, Safari 10.1+, Edge 79+).
`Intl.RelativeTimeFormat` works in Chrome 71+, Firefox 65+, and Safari 14+. Older browsers get the English fallback.

## License

[MIT](LICENSE)
