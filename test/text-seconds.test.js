import test from 'node:test';
import assert from 'node:assert/strict';
import { RRule, RRuleSet, registerToTextLocale } from '../dist/index.js';

const makeRule = (freq, second) => RRule.fromString(
  'DTSTART:20260414T000000Z\nRRULE:FREQ=' + freq + ';BYMINUTE=15;BYSECOND=' + second + ';COUNT=2',
);

for (const [freq, unit, fr] of [
  ['HOURLY', 'hour', 'heure'], ['MINUTELY', 'minute', 'minute'], ['SECONDLY', 'second', 'seconde'],
]) {
  test('RRule.toText distinguishes ' + freq + ' occurrences within a minute', () => {
    for (const second of [10, 40]) {
      const rule = makeRule(freq, second);
      assert.equal(rule.all()[0].toISOString(), '2026-04-14T00:15:' + second + '.000Z');
      assert.equal(rule.toText(), 'every ' + unit + ' at minute 15 and at second ' + second + ' for 2 times');
      assert.equal(rule.toText({ locale: 'fr-FR' }),
        'chaque ' + fr + ' à la minute 15 et à la seconde ' + second + ' pendant 2 occurrences');
      assert.equal(rule.isFullyConvertibleToText(), true);
    }
  });
}

test('RRuleSet keeps both second selectors visible after cloning', () => {
  const set = new RRuleSet();
  for (const second of [10, 40]) set.rrule(makeRule('HOURLY', second));
  const clone = set.clone();
  assert.match(clone.toText(), /at second 10.*at second 40/);
  assert.equal(clone.isFullyConvertibleToText(), true);
  assert.deepEqual(clone.all().map(date => date.getUTCSeconds()), [10, 40, 10, 40]);
  registerToTextLocale('en-no-seconds', { secondsPhrase: () => ' ' });
  assert.equal(clone.isFullyConvertibleToText({ locale: 'en-no-seconds' }), false);
});
