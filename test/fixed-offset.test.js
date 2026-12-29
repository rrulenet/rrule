import test from 'node:test';
import assert from 'node:assert/strict';
import { rrulestr } from '../dist/index.js';

const iso = rule => rule.all().map(date => date.toISOString());

test('classic singleton retains a quoted offset without an RRULE', () => {
  const text = 'DTSTART;TZID="-03:30":20260307T234500';
  const single = rrulestr(text);
  assert.equal(single.toString(), text);
  assert.deepEqual(iso(rrulestr(single.toString())), ['2026-03-08T03:15:00.000Z']);
});

test('classic date sets round trip multiple additions and exclusions with fixed offsets', () => {
  const text = 'RDATE;TZID="+05:45":20260307T001500,20260308T001500\nEXDATE;TZID="+05:45":20260307T001500';
  const set = rrulestr(text);
  assert.equal(set.clone().toString(), text);
  assert.deepEqual(iso(rrulestr(set.toString())), ['2026-03-07T18:30:00.000Z']);
});
