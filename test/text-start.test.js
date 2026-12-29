import test from 'node:test';
import assert from 'node:assert/strict';
import { RRule } from '../dist/index.js';

const iso = rule => rule.all().map(date => date.toISOString());

for (const phrase of ['starting from', 'starts on']) {
  test(phrase + ' sets the UTC anchor independently of the current time', () => {
    const text = 'every day ' + phrase + ' January 1, 2025 for 2 times';
    assert.equal(RRule.parseText(text).dtstart?.toISOString(), '2025-01-01T00:00:00.000Z');
    const rule = RRule.fromText(text);
    assert.deepEqual(iso(rule), ['2025-01-01T00:00:00.000Z', '2025-01-02T00:00:00.000Z']);
    assert.equal(rule.toString(), 'DTSTART:20250101T000000Z\nRRULE:FREQ=DAILY;COUNT=2');
    assert.deepEqual(iso(RRule.fromString(rule.toString())), iso(rule));
  });

  test(phrase + ' separates weekdays, UTC clocks and counts in either order', () => {
    const start = phrase + ' April 14, 2026';
    const prefix = 'every week on Monday and Wednesday';
    for (const suffix of [
      'at 9:15 AM UTC ' + start + ' for 2 times',
      'at 9:15 AM UTC for 2 times ' + start,
      start + ' at 9:15 AM UTC for 2 times',
    ]) {
      const rule = RRule.fromText(prefix + ' ' + suffix);
      assert.deepEqual(iso(rule), ['2026-04-15T09:15:00.000Z', '2026-04-20T09:15:00.000Z']);
    }
    const clocks = RRule.fromText(prefix + ' at 9 AM and 5 PM UTC ' + start + ' for 2 times');
    assert.deepEqual(iso(clocks), ['2026-04-15T09:00:00.000Z', '2026-04-15T17:00:00.000Z']);
  });

  test(phrase + ' preserves an inclusive until and a leap-day start', () => {
    for (const suffix of [
      phrase + ' February 29, 2024 until March 1, 2024',
      'until 2024-03-01T00:00:00Z ' + phrase + ' February 29, 2024',
    ]) {
      assert.deepEqual(iso(RRule.fromText('every day ' + suffix)), [
        '2024-02-29T00:00:00.000Z', '2024-03-01T00:00:00.000Z',
      ]);
    }
  });

  test(phrase + ' keeps the start month out of month and weekday selectors', () => {
    const tail = ' ' + phrase + ' October 1, 2025 for 2 times';
    const months = RRule.fromText('every January, February on the 1st Friday' + tail);
    assert.deepEqual(iso(months), ['2026-01-02T00:00:00.000Z', '2026-02-06T00:00:00.000Z']);
    assert.deepEqual(iso(RRule.fromText('every Monday and Friday' + tail)), [
      '2025-10-03T00:00:00.000Z', '2025-10-06T00:00:00.000Z',
    ]);
  });

  test(phrase + ' rejects missing, malformed and impossible dates', () => {
    for (const date of ['', 'tomorrow', '2025-01-01', 'January 1 2025', 'January 1, 25',
      'Janxyz 1, 2025', 'February 29, 2025', 'April 31, 2026', 'May 0, 2025', 'May 12, 20252']) {
      const text = 'every day ' + phrase + ' ' + date;
      assert.throws(() => RRule.parseText(text), /DTSTART/, text);
      assert.throws(() => RRule.fromText(text), /DTSTART/, text);
    }
  });
}

test('start clauses accept existing short months, mixed case and normalized whitespace', () => {
  for (const [input, expected] of [['FeB 29, 2024', '2024-02-29'], ['Sept 1, 2026', '2026-09-01'],
    ['January 2, 0099', '0099-01-02']]) {
    const options = RRule.parseText(' Every  day\tSTARTS ON\n' + input + '  ', 'en-US');
    assert.equal(options.dtstart?.toISOString(), expected + 'T00:00:00.000Z');
  }
  assert.throws(() => RRule.parseText('every day starts on May 1, 2025', 'fr'), /English only/);
});

test('reject duplicate start clauses rather than silently selecting one', () => {
  for (const suffix of ['starts on January 2, 2025', 'starting from January 1, 2025', 'starts on tomorrow']) {
    assert.throws(() => RRule.fromText('every day starts on January 1, 2025 ' + suffix), /DTSTART/);
  }
});

test('a weekly date anchor is distinct from a week-start weekday', () => {
  const rule = RRule.fromText('every week starts on January 1, 2025 for 2 times');
  assert.deepEqual(iso(rule), ['2025-01-01T00:00:00.000Z', '2025-01-08T00:00:00.000Z']);
  assert.equal(RRule.fromText('every week starts on Sunday').toString(), 'RRULE:FREQ=WEEKLY;BYDAY=SU');
  const weekly = 'every week on Monday and Wednesday at 9 AM UTC';
  const options = RRule.parseText(weekly + ' week starts on Sunday');
  assert.equal(options.dtstart, null);
  assert.deepEqual(options.byweekday.map(String), ['MO', 'WE']);
  assert.equal(options.wkst, 6);
  const dated = RRule.fromText(weekly + ' starts on April 14, 2026 for 2 times week starts on Sunday');
  assert.deepEqual(iso(dated), ['2026-04-15T09:00:00.000Z', '2026-04-20T09:00:00.000Z']);
});

test('rules without a start retain the default and still enforce COUNT versus UNTIL', () => {
  assert.equal(RRule.parseText('every day for 3 times').dtstart, null);
  assert.throws(() => RRule.fromText('every day starts on January 1, 2025 for 3 times until January 3, 2025'),
    /mutually exclusive/);
});

test('a clock after a start date does not hide a leading month list', () => {
  const rule = RRule.fromText('every January and June starts on October 1, 2025 at 9 AM UTC for 2 times');
  assert.deepEqual(iso(rule), ['2026-01-01T09:00:00.000Z', '2026-06-01T09:00:00.000Z']);
});

test('English text with a start and a week boundary survives a round trip', () => {
  const rule = RRule.fromString('DTSTART:20260414T090000Z\nRRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE;WKST=SU;COUNT=4');
  const text = rule.toText({ includeDtstart: true });
  assert.match(text, /starting from April 14, 2026 week starts on Sunday/);
  const copy = RRule.fromText(text);
  assert.deepEqual(iso(copy), iso(rule));
  assert.equal(copy.options.wkst, 6);
});
