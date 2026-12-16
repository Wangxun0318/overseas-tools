/**
 * Locale-safe US English formatting for BigInt integers and scaled USD amounts.
 * Operates directly on BigInt strings to avoid Number precision loss on large values.
 */

import { roundScaledHalfUp } from './decimal.mjs';

/**
 * Insert comma thousands separators into a non-negative integer digit string.
 *
 * @param {bigint} value
 * @returns {string}
 */
export function formatBigInt(value) {
  const isNegative = value < 0n;
  const digits = (isNegative ? -value : value).toString();
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return isNegative ? `-${grouped}` : grouped;
}

/**
 * Format a non-negative scaled USD BigInt (e.g. scale=9) to "$X,XXX.XX"
 * using half-up rounding to 2 decimal places.
 *
 * @param {bigint} scaledAmount
 * @param {number} [scale=9]
 * @returns {string}
 */
export function formatUsd(scaledAmount, scale = 9) {
  const cents = roundScaledHalfUp(scaledAmount, scale, 2);
  const wholeDollars = cents / 100n;
  const remCents = cents % 100n;
  return `$${formatBigInt(wholeDollars)}.${remCents.toString().padStart(2, '0')}`;
}

/**
 * Format a remaining revenue gap (scaled BigInt, e.g. scale=9).
 * When the actual gap is strictly between $0 and $0.01, display "Less than $0.01"
 * so positive sub-cent gaps are never misrepresented as "$0.00" or rounded to "$0.01".
 *
 * @param {bigint} scaledAmount
 * @param {number} [scale=9]
 * @returns {string}
 */
export function formatGapUsd(scaledAmount, scale = 9) {
  const oneCent = 10n ** BigInt(scale - 2);
  if (scaledAmount > 0n && scaledAmount < oneCent) {
    return 'Less than $0.01';
  }
  return formatUsd(scaledAmount, scale);
}

/**
 * Format a non-negative RPM value (scaled by 10^6) cleanly for display,
 * preserving meaningful decimals (minimum 2 decimals, trimming trailing zeros beyond 2).
 *
 * @param {bigint} rpmMicros
 * @returns {string}
 */
export function formatRpm(rpmMicros) {
  const whole = rpmMicros / 1_000_000n;
  const frac = (rpmMicros % 1_000_000n).toString().padStart(6, '0');
  const trimmed = frac.replace(/0+$/, '');
  const displayFrac = trimmed.length < 2 ? trimmed.padEnd(2, '0') : trimmed;
  return `$${formatBigInt(whole)}.${displayFrac}`;
}
