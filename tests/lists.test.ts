import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, dayName, dayOf, isDay, readDay, sinceName } from '../src/core/days.ts';
import { byDay, byMonth, isRecent, sum } from '../src/core/lists.ts';
import type { Expense } from '../src/core/types.ts';

let at = 0;
const e = (date: string, cents: number, what = 'x'): Expense => ({ id: String(++at), at, date, cents, what });

test('days count across months, years and leap days', () => {
  assert.equal(addDays('2027-01-01', -1), '2026-12-31');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-03-08', 1), '2026-03-09');
  assert.equal(dayOf(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
});

test('tells real days from others', () => {
  for (const day of ['2026-02-28', '2028-02-29', '1970-01-01', '2099-12-31']) assert.ok(isDay(day), day);
  for (const day of ['2026-02-29', '2026-13-01', '2026-00-10', '0202-01-01', '2100-01-01', '2026-1-1', '', 'today']) assert.ok(!isDay(day), day);
});

test('reads days as spreadsheets write them', () => {
  assert.equal(readDay('2026-12-28'), '2026-12-28');
  assert.equal(readDay('12/28/2026'), '2026-12-28');
  assert.equal(readDay('1/2/26'), '2026-01-02');
  assert.equal(readDay('2026-12-28T10:00:00Z'), '2026-12-28');
  for (const text of ['28/12/2026', '2026-12-281', 'Dec 28', '']) assert.equal(readDay(text), null, text);
});

test('names days from where today stands', () => {
  const today = '2027-01-01';
  assert.equal(dayName(today, today), 'Today');
  assert.equal(dayName('2026-12-31', today), 'Yesterday');
  assert.equal(dayName('2026-12-28', today), 'Mon, Dec 28');
  assert.equal(dayName('2025-12-28', today), 'Dec 28, 2025');
  assert.equal(sinceName('2026-03-03', today), 'Mar 3, 2026');
  assert.equal(sinceName('2027-01-01', today), 'Jan 1');
});

test('the last 7 days are today and the six before', () => {
  const today = '2027-01-01';
  assert.ok(isRecent('2027-01-01', today));
  assert.ok(isRecent('2026-12-26', today));
  assert.ok(!isRecent('2026-12-25', today));
  assert.ok(!isRecent('2027-01-02', today));
});

test('groups are newest first and their sums add up to the cent', () => {
  const list = [e('2026-12-30', 10, 'first'), e('2027-01-01', 20), e('2026-12-30', 20, 'second'), e('2026-11-30', 1)];
  const days = byDay(list, '2027-01-01');
  assert.deepEqual(days.map((g) => [g.title, g.cents]), [['Today', 20], ['Wed, Dec 30', 30], ['Mon, Nov 30', 1]]);
  assert.deepEqual(days[1]!.rows.map((r) => r.what), ['second', 'first']);
  assert.deepEqual(byMonth(list).map((g) => [g.title, g.cents]), [['January 2027', 20], ['December 2026', 30], ['November 2026', 1]]);
  assert.equal(sum(list), 51);
  assert.equal(sum([]), 0);
});
