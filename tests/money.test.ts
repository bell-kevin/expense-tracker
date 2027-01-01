import assert from 'node:assert/strict';
import { test } from 'node:test';
import { money, MOST, readMoney, typed } from '../src/core/money.ts';

test('reads amounts the way people write them', () => {
  const same: [string, number][] = [
    ['12', 1200], ['12.5', 1250], ['12.50', 1250], ['12.', 1200], ['.99', 99], ['0.05', 5], ['$8', 800], ['$ 1,234.50', 123450],
    ['1,234', 123400], ['1,234,567.89', 123456789], ['12,50', 1250], ['12,5', 1250], [' 7 ', 700], ['007', 700], ['99999999.99', MOST],
  ];
  for (const [text, cents] of same) assert.equal(readMoney(text), cents, text);
});

test('gives nothing for what is no amount', () => {
  for (const text of ['', ' ', '$', '.', ',', '0', '0.00', '-5', '1.234', '12.345', '1.2.3', '12a', 'ten', '1,23,4', '1e5', 'Infinity', '100000000', '٣'])
    assert.equal(readMoney(text), null, text);
});

test('every amount survives being shown in the form and read again', () => {
  for (const cents of [1, 5, 99, 100, 101, 1250, 2999, 123450, MOST]) assert.equal(readMoney(typed(cents)), cents);
  for (const cents of [1, 1250, 123456789]) assert.equal(readMoney(money(cents)), cents);
  assert.equal(money(123456789), '$1,234,567.89');
});
