import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LONGEST, missing, readBackup, tidy, writeBackup } from '../src/core/backup.ts';
import type { Expense } from '../src/core/types.ts';

let at = 0;
const e = (date: string, cents: number, what: string): Expense => ({ id: String(++at), at, date, cents, what });
const fields = ({ date, cents, what }: Pick<Expense, 'date' | 'cents' | 'what'>) => ({ date, cents, what });

test('a backup reads back exactly, whatever the words are', () => {
  const list = [
    e('2026-12-01', 1250, 'Groceries'), e('2026-12-01', 99, 'Paper, pens; "good" ones'), e('2026-12-02', 123456789, 'Café für Zoë 🎂'),
    e('2026-12-03', 5, '=SUM(A1:A9)'), e('2026-12-03', 5, '-5 off'), e('2026-12-03', 5, '+1 ticket'), e('2026-12-03', 5, '@home'),
    e('2026-12-04', 7, "'quoted'"), e('2026-12-04', 7, "'=odd"), e('2026-12-05', 8, 'Date,Description,Amount'),
  ];
  const text = writeBackup([...list].reverse());
  const back = readBackup(text)!;
  assert.deepEqual(back.rows, list.map(fields));
  assert.deepEqual(back.unread, []);
  // No cell may start as a formula.
  for (const line of text.split('\r\n')) assert.doesNotMatch(line, /,"?[=+@-]/);
  assert.match(text, /^\uFEFFDate,Description,Amount\r\n2026-12-01,Groceries,12\.50\r\n/);
});

test('reads a table that a spreadsheet saved again', () => {
  const rows = [{ date: '2026-12-28', what: 'Gas', cents: 123450 }];
  assert.deepEqual(readBackup('Date,Description,Amount\r\n12/28/2026,Gas,"$1,234.50"\r\n')!.rows, rows);
  assert.deepEqual(readBackup('\uFEFFAmount;Date;Description\n1234,50;2026-12-28;Gas')!.rows, rows);
  assert.deepEqual(readBackup('date\tdescription\tamount\textra\n2026-12-28\tGas\t1234.5\tx\n\n\n')!.rows, rows);
});

test('says which lines are no expense', () => {
  const back = readBackup('Date,Description,Amount\n2026-12-28,Gas,10\n2026-12-28,,10\n"2026-12-28","two\nlines",3\nTotal,,10\n2026-12-28,Refund,-4\n')!;
  assert.deepEqual(back.rows.map((r) => r.what), ['Gas', 'two lines']);
  assert.deepEqual(back.unread, [3, 6, 7]);
});

test('turns away other files', () => {
  for (const text of ['', '\n\n', '{"a":1}', 'Name,Phone\nA,1', '%PDF-1.7', 'Date,Amount\n2026-12-28,4']) assert.equal(readBackup(text), null, text);
});

test('opening a backup twice adds nothing, and two equal coffees stay two', () => {
  const coffee = { date: '2026-12-28', cents: 450, what: 'Coffee' };
  const file = [coffee, coffee, { ...coffee, what: 'Bagel' }];
  assert.equal(missing([], file).length, 3);
  assert.deepEqual(missing([{ ...coffee, id: '1', at: 1 }], file), [coffee, file[2]]);
  assert.deepEqual(missing(file.map((f, i) => ({ ...f, id: String(i), at: i })), file), []);
});

test('tidies descriptions', () => {
  assert.equal(tidy('  two \n words '), 'two words');
  assert.equal(tidy('a'.repeat(500)).length, LONGEST);
});
