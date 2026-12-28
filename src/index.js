/**
 * tiny-time-ago
 * A tiny, zero-dependency relative time formatter and <time-ago> web component.
 *
 * MIT License. See LICENSE.
 */

const SECOND = 1;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

const UNITS = [
  { unit: "year", seconds: YEAR },
  { unit: "month", seconds: MONTH },
  { unit: "week", seconds: WEEK },
  { unit: "day", seconds: DAY },
  { unit: "hour", seconds: HOUR },
  { unit: "minute", seconds: MINUTE },
  { unit: "second", seconds: SECOND },
];

const NUMERIC_VALUES = new Set(["auto", "always"]);
const STYLE_VALUES = new Set(["long", "short", "narrow"]);

/**
 * Convert a Date, timestamp, or date string to milliseconds.
 * @param {Date|number|string} value
 * @returns {number}
 */
function toTimestamp(value) {
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  return Date.parse(String(value));
}

/**
 * Pick a rounding unit and signed value for a time difference in seconds.
 * Past times get a negative value; future times get a positive value.
 * @param {number} diffSeconds
 * @returns {{ value: number, unit: string }}
 */
function roundToUnit(diffSeconds) {
  const abs = Math.abs(diffSeconds);
  const sign = diffSeconds < 0 ? -1 : 1;

  // Under 5 seconds reads as "now".
  if (abs < 5) return { value: 0, unit: "second" };

  // Under 45 seconds, keep second precision so short ago times stay accurate.
  if (abs < 45) {
    return { value: sign * Math.round(abs), unit: "second" };
  }

  // From 45 seconds up, round to the largest unit that fits.
  let chosen = { unit: "minute", seconds: MINUTE };
  for (const candidate of UNITS) {
    if (candidate.unit === "second") continue;
    if (abs >= candidate.seconds) {
      chosen = candidate;
      break;
    }
  }

  return { value: sign * Math.round(abs / chosen.seconds), unit: chosen.unit };
}

/**
 * Get the rounded value and unit for a date relative to `now`.
 * @param {Date|number|string} date
 * @param {Date|number|string} [now]
 * @returns {{ value: number, unit: string }}
 */
export function relativeTimeParts(date, now = Date.now()) {
  const time = toTimestamp(date);
  const base = toTimestamp(now);

  if (!Number.isFinite(time) || !Number.isFinite(base)) {
    throw new TypeError("tiny-time-ago: expected a valid date for \"date\" and \"now\".");
  }

  return roundToUnit((time - base) / 1000);
}

function fallbackFormat(value, unit, numeric, style) {
  const abs = Math.abs(value);
  const short = style !== "long";
  const names = short
    ? { year: "yr.", month: "mo.", week: "wk.", day: "d", hour: "hr.", minute: "min.", second: "sec." }
    : { year: "year", month: "month", week: "week", day: "day", hour: "hour", minute: "minute", second: "second" };
  const name = names[unit] ?? unit;

  if (numeric === "auto") {
    if (value === 0) return "now";
    if (value === -1 && unit === "day") return "yesterday";
    if (value === -1) return `last ${name}`;
    if (value === 1) return `next ${name}`;
  }

  const plural = abs === 1 || short ? name : `${name}s`;
  return value < 0 ? `${abs} ${plural} ago` : `in ${abs} ${plural}`;
}

/**
 * Format a date as a relative time string, for example "5 minutes ago".
 * @param {Date|number|string} date
 * @param {object} [options]
 * @param {Date|number|string} [options.now] Reference time. Defaults to the current time.
 * @param {string} [options.locale] BCP 47 language tag, for example "en" or "de". Defaults to the runtime locale.
 * @param {"auto"|"always"} [options.numeric] "auto" gives words like "yesterday"; "always" gives "1 day ago".
 * @param {"long"|"short"|"narrow"} [options.style] Output length. "long" gives "5 minutes ago".
 * @returns {string}
 */
export function formatRelativeTime(date, options = {}) {
  const {
    now = Date.now(),
    locale,
    numeric = "auto",
    style = "long",
  } = options;

  const parts = relativeTimeParts(date, now);
  const safeNumeric = NUMERIC_VALUES.has(numeric) ? numeric : "auto";
  const safeStyle = STYLE_VALUES.has(style) ? style : "long";

  if (typeof Intl !== "undefined" && typeof Intl.RelativeTimeFormat === "function") {
    try {
      const formatter = new Intl.RelativeTimeFormat(locale, {
        numeric: safeNumeric,
        style: safeStyle,
      });
      return formatter.format(parts.value, parts.unit);
    } catch {
      // An invalid locale or option falls through to the English formatter.
    }
  }

  return fallbackFormat(parts.value, parts.unit, safeNumeric, safeStyle);
}

/**
 * Format a date as an absolute string, for use in a tooltip.
 * @param {Date|number|string} date
 * @param {string} [locale]
 * @returns {string}
 */
export function formatAbsolute(date, locale) {
  const time = toTimestamp(date);
  if (!Number.isFinite(time)) return "";

  try {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(time);
  } catch {
    return new Date(time).toISOString();
  }
}

const BaseElement = typeof HTMLElement !== "undefined" ? HTMLElement : class {};

/**
 * <time-ago datetime="2026-12-28T12:00:00Z">December 28, 2026</time-ago>
 *
 * Shows the relative time inside the element and keeps it fresh.
 * The text inside the tag is the fallback shown before the script runs.
 */
export class TimeAgoElement extends BaseElement {
  static get observedAttributes() {
    return ["datetime", "locale", "numeric", "style", "refresh"];
  }

  constructor() {
    super();
    this._timer = null;
    this._onVisibilityChange = () => {
      if (typeof document !== "undefined" && !document.hidden) this._render();
    };
  }

  get datetime() {
    return this.getAttribute("datetime") ?? "";
  }

  set datetime(value) {
    this.setAttribute("datetime", String(value));
  }

  get locale() {
    return this.getAttribute("locale") ?? undefined;
  }

  get numeric() {
    const value = this.getAttribute("numeric");
    return NUMERIC_VALUES.has(value) ? value : "auto";
  }

  get style() {
    const value = this.getAttribute("style");
    return STYLE_VALUES.has(value) ? value : "long";
  }

  /** How often to refresh, in seconds. Defaults to 30, capped at 60. */
  get refreshSeconds() {
    const value = Number(this.getAttribute("refresh"));
    return Number.isFinite(value) && value > 0 ? Math.min(value, 60) : 30;
  }

  connectedCallback() {
    this._ensureTitle();
    this._render();
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this._onVisibilityChange);
    }
  }

  disconnectedCallback() {
    this._stopTimer();
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this._onVisibilityChange);
    }
  }

  attributeChangedCallback(name) {
    if (name === "datetime" && this.isConnected) this._ensureTitle();
    if (this.isConnected) this._render();
  }

  /** Re-render now and return the text. */
  update(now = Date.now()) {
    return this._render(now);
  }

  _ensureTitle() {
    if (this.hasAttribute("title")) return;
    const absolute = formatAbsolute(this.getAttribute("datetime"), this.locale);
    if (absolute) this.setAttribute("title", absolute);
  }

  _stopTimer() {
    if (this._timer !== null) {
      clearTimeout(this._timer);
      this._timer = null;
    }
  }

  _render(now = Date.now()) {
    this._stopTimer();
    if (!this.isConnected) return "";

    const raw = this.getAttribute("datetime");
    let text;
    try {
      text = formatRelativeTime(raw, {
        now,
        locale: this.locale,
        numeric: this.numeric,
        style: this.style,
      });
    } catch {
      text = raw ?? "";
    }

    if (text && this.textContent !== text) this.textContent = text;
    this._schedule(now);
    return text;
  }

  _schedule(now) {
    let delay = this.refreshSeconds * 1000;
    try {
      const parts = relativeTimeParts(this.getAttribute("datetime"), now);
      // Keep fresh to the second while the value is measured in seconds.
      if (parts.unit === "second") delay = 1000;
    } catch {
      return;
    }
    this._timer = setTimeout(() => this._render(), delay);
  }
}

/**
 * Register the <time-ago> element. Safe to call more than once.
 * @param {string} [tagName]
 * @returns {boolean} true when the element is registered.
 */
export function defineTimeAgo(tagName = "time-ago") {
  if (typeof customElements === "undefined" || typeof HTMLElement === "undefined") {
    return false;
  }
  if (!customElements.get(tagName)) customElements.define(tagName, TimeAgoElement);
  return true;
}

// Register on import in the browser. This is a no-op in Node and other runtimes.
defineTimeAgo();

export default TimeAgoElement;
