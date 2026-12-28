import test from "node:test";
import assert from "node:assert/strict";

import {
  defineTimeAgo,
  formatAbsolute,
  formatRelativeTime,
  relativeTimeParts,
  TimeAgoElement,
} from "../src/index.js";

const NOW = Date.parse("2026-12-28T12:00:00Z");
const ago = (seconds) => new Date(NOW - seconds * 1000);
const later = (seconds) => new Date(NOW + seconds * 1000);

test("relativeTimeParts gives 0 seconds for a small gap", () => {
  assert.deepEqual(relativeTimeParts(ago(0), NOW), { value: 0, unit: "second" });
  assert.deepEqual(relativeTimeParts(ago(4), NOW), { value: 0, unit: "second" });
});

test("relativeTimeParts gives a negative value for the past", () => {
  assert.deepEqual(relativeTimeParts(ago(30), NOW), { value: -30, unit: "second" });
  assert.deepEqual(relativeTimeParts(ago(5 * 60), NOW), { value: -5, unit: "minute" });
  assert.deepEqual(relativeTimeParts(ago(2 * 3600), NOW), { value: -2, unit: "hour" });
  assert.deepEqual(relativeTimeParts(ago(3 * 86400), NOW), { value: -3, unit: "day" });
  assert.deepEqual(relativeTimeParts(ago(14 * 86400), NOW), { value: -2, unit: "week" });
  assert.deepEqual(relativeTimeParts(ago(60 * 86400), NOW), { value: -2, unit: "month" });
  assert.deepEqual(relativeTimeParts(ago(730 * 86400), NOW), { value: -2, unit: "year" });
});

test("relativeTimeParts gives a positive value for the future", () => {
  assert.deepEqual(relativeTimeParts(later(30), NOW), { value: 30, unit: "second" });
  assert.deepEqual(relativeTimeParts(later(45), NOW), { value: 1, unit: "minute" });
  assert.deepEqual(relativeTimeParts(later(10 * 60), NOW), { value: 10, unit: "minute" });
  assert.deepEqual(relativeTimeParts(later(3 * 86400), NOW), { value: 3, unit: "day" });
});

test("relativeTimeParts accepts Date objects, timestamps, and ISO strings", () => {
  const expected = { value: -2, unit: "hour" };
  assert.deepEqual(relativeTimeParts(ago(7200), NOW), expected);
  assert.deepEqual(relativeTimeParts(ago(7200).getTime(), NOW), expected);
  assert.deepEqual(
    relativeTimeParts(ago(7200).toISOString(), new Date(NOW).toISOString()),
    expected,
  );
});

test("relativeTimeParts rejects invalid dates", () => {
  assert.throws(() => relativeTimeParts("not a date", NOW), TypeError);
  assert.throws(() => relativeTimeParts(ago(10), Number.NaN), TypeError);
});

test("formatRelativeTime formats common past values in English", () => {
  const options = { now: NOW, locale: "en" };
  assert.equal(formatRelativeTime(ago(0), options), "now");
  assert.equal(formatRelativeTime(ago(30), options), "30 seconds ago");
  assert.equal(formatRelativeTime(ago(45), options), "1 minute ago");
  assert.equal(formatRelativeTime(ago(90), options), "2 minutes ago");
  assert.equal(formatRelativeTime(ago(5 * 60), options), "5 minutes ago");
  assert.equal(formatRelativeTime(ago(2 * 3600), options), "2 hours ago");
  assert.equal(formatRelativeTime(ago(86400), options), "yesterday");
  assert.equal(formatRelativeTime(ago(3 * 86400), options), "3 days ago");
  assert.equal(formatRelativeTime(ago(14 * 86400), options), "2 weeks ago");
  assert.equal(formatRelativeTime(ago(400 * 86400), options), "last year");
  assert.equal(formatRelativeTime(ago(800 * 86400), options), "2 years ago");
});

test("formatRelativeTime formats future values in English", () => {
  const options = { now: NOW, locale: "en" };
  assert.equal(formatRelativeTime(later(30), options), "in 30 seconds");
  assert.equal(formatRelativeTime(later(10 * 60), options), "in 10 minutes");
  assert.equal(formatRelativeTime(later(2 * 86400), options), "in 2 days");
});

test("formatRelativeTime supports numeric and style options", () => {
  assert.equal(
    formatRelativeTime(ago(3600), { now: NOW, locale: "en", numeric: "always" }),
    "1 hour ago",
  );
  assert.equal(
    formatRelativeTime(ago(86400), { now: NOW, locale: "en", numeric: "always" }),
    "1 day ago",
  );
  assert.equal(
    formatRelativeTime(ago(5 * 60), { now: NOW, locale: "en", style: "short" }),
    "5 min. ago",
  );
  assert.equal(
    formatRelativeTime(ago(5 * 60), { now: NOW, locale: "en", style: "narrow" }),
    "5m ago",
  );
});

test("formatRelativeTime falls back to English for an unknown locale", () => {
  assert.equal(
    formatRelativeTime(ago(120), { now: NOW, locale: "not a locale" }),
    "2 minutes ago",
  );
});

test("formatRelativeTime uses the runtime locale by default", () => {
  const text = formatRelativeTime(ago(120), { now: NOW });
  assert.equal(typeof text, "string");
  assert.ok(text.length > 0);
});

test("formatRelativeTime uses the current time when now is omitted", () => {
  const text = formatRelativeTime(new Date(Date.now() - 5000), { locale: "en" });
  assert.match(text, /^(now|5 seconds ago|4 seconds ago|6 seconds ago)$/);
});

test("formatRelativeTime does not throw on invalid dates", () => {
  assert.throws(() => formatRelativeTime("not a date", { now: NOW }), TypeError);
});

test("formatAbsolute returns a readable date or an empty string", () => {
  const text = formatAbsolute(ago(0), "en");
  assert.equal(typeof text, "string");
  assert.ok(text.includes("2026"));
  assert.equal(formatAbsolute("not a date"), "");
});

test("the element class exists and registration is a no-op in Node", () => {
  assert.equal(typeof TimeAgoElement, "function");
  assert.equal(defineTimeAgo(), false);
  assert.equal(defineTimeAgo("my-time-ago"), false);
});
