import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ceilDiv,
  parseNonNegativeDecimal,
  parseNonNegativeInt,
  parsePositiveInt,
  roundScaledHalfUp,
} from '../src/shared/decimal.mjs';
import { formatBigInt, formatGapUsd, formatRpm, formatUsd } from '../src/shared/format.mjs';

test('parseNonNegativeInt accepts 0, positive ints, and standard comma groups', () => {
  assert.deepEqual(parseNonNegativeInt('0'), { ok: true, value: 0n });
  assert.deepEqual(parseNonNegativeInt('10000'), { ok: true, value: 10000n });
  assert.deepEqual(parseNonNegativeInt('10,000'), { ok: true, value: 10000n });
  assert.deepEqual(parseNonNegativeInt('1,100,000'), { ok: true, value: 1100000n });
  assert.deepEqual(parseNonNegativeInt('  42  '), { ok: true, value: 42n });
});

test('parseNonNegativeInt rejects empty, negative, decimals, scientific notation, and bad commas', () => {
  assert.deepEqual(parseNonNegativeInt(''), { ok: false, code: 'empty' });
  assert.deepEqual(parseNonNegativeInt('-1'), { ok: false, code: 'negative' });
  assert.deepEqual(parseNonNegativeInt('10.5'), { ok: false, code: 'not_integer' });
  assert.deepEqual(parseNonNegativeInt('10.0'), { ok: false, code: 'not_integer' });
  assert.deepEqual(parseNonNegativeInt('1e5'), { ok: false, code: 'invalid' });
  assert.deepEqual(parseNonNegativeInt('1,23'), { ok: false, code: 'invalid' });
  assert.deepEqual(parseNonNegativeInt('abc'), { ok: false, code: 'invalid' });
});

test('parsePositiveInt rejects 0 and negatives', () => {
  assert.deepEqual(parsePositiveInt('0'), { ok: false, code: 'not_positive' });
  assert.deepEqual(parsePositiveInt('-3'), { ok: false, code: 'negative' });
  assert.deepEqual(parsePositiveInt('1.5'), { ok: false, code: 'not_integer' });
  assert.deepEqual(parsePositiveInt('1'), { ok: true, value: 1n });
  assert.deepEqual(parsePositiveInt('3'), { ok: true, value: 3n });
});

test('parseNonNegativeDecimal enforces max decimal places exactly', () => {
  assert.deepEqual(parseNonNegativeDecimal('0', 6), { ok: true, value: 0n });
  assert.deepEqual(parseNonNegativeDecimal('4', 6), { ok: true, value: 4_000_000n });
  assert.deepEqual(parseNonNegativeDecimal('0.05', 6), { ok: true, value: 50_000n });
  assert.deepEqual(parseNonNegativeDecimal('.05', 6), { ok: true, value: 50_000n });
  assert.deepEqual(parseNonNegativeDecimal('0.123456', 6), { ok: true, value: 123_456n });
  assert.deepEqual(parseNonNegativeDecimal('0.1234567', 6), {
    ok: false,
    code: 'too_many_decimals',
  });
  assert.deepEqual(parseNonNegativeDecimal('100.25', 2), { ok: true, value: 10025n });
  assert.deepEqual(parseNonNegativeDecimal('100.255', 2), {
    ok: false,
    code: 'too_many_decimals',
  });
  assert.deepEqual(parseNonNegativeDecimal('-0.01', 6), { ok: false, code: 'negative' });
});

test('ceilDiv computes exact ceiling without floating-point error', () => {
  assert.equal(ceilDiv(0n, 3n), 0n);
  assert.equal(ceilDiv(1000n, 3n), 334n);
  assert.equal(ceilDiv(334n, 2n), 167n);
  assert.equal(ceilDiv(13750n, 3n), 4584n);
  assert.equal(ceilDiv(1100000n, 3n), 366667n);
  assert.equal(ceilDiv(12n, 3n), 4n);
  assert.throws(() => ceilDiv(10n, 0n), RangeError);
});

test('roundScaledHalfUp and formatUsd handle half-up rounding and large values accurately', () => {
  assert.equal(roundScaledHalfUp(4_999_999n, 9, 2), 0n);
  assert.equal(roundScaledHalfUp(5_000_000n, 9, 2), 1n);
  assert.equal(formatUsd(45_000_000_000n), '$45.00');
  assert.equal(formatUsd(8_000_000n), '$0.01');
  assert.equal(formatUsd(1_234_567_890_000_000n), '$1,234,567.89');
  assert.equal(formatBigInt(1_100_000n), '1,100,000');
  assert.equal(formatRpm(4_000_000n), '$4.00');
  assert.equal(formatRpm(50_000n), '$0.05');
  assert.equal(formatRpm(123_450n), '$0.12345');
});

test('BUG-001: formatGapUsd displays "Less than $0.01" for any gap strictly between $0 and $0.01', () => {
  assert.equal(formatGapUsd(0n), '$0.00');
  assert.equal(formatGapUsd(1n), 'Less than $0.01');
  assert.equal(formatGapUsd(4_000_000n), 'Less than $0.01'); // $0.004
  assert.equal(formatGapUsd(5_000_000n), 'Less than $0.01'); // $0.005
  assert.equal(formatGapUsd(9_999_999n), 'Less than $0.01'); // $0.009999999
  assert.equal(formatGapUsd(10_000_000n), '$0.01'); // exactly $0.01
  assert.equal(formatGapUsd(55_000_000_000n), '$55.00');
});
