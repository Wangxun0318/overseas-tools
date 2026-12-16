/**
 * Exact fixed-point decimal & rational integer arithmetic using BigInt.
 * Eliminates IEEE-754 floating-point drift in financial and view-target calculations.
 */

const DECIMAL_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
const INTEGER_PATTERN = /^[+-]?\d+$/;

/**
 * Normalize raw user input string by trimming whitespace and removing
 * standard comma thousands separators (e.g. "10,000" -> "10000").
 * Rejects malformed comma groupings like "1,2" or ",100" by only stripping
 * commas when they follow valid thousands grouping or returning trimmed raw.
 *
 * @param {unknown} raw
 * @returns {string}
 */
export function normalizeNumericInput(raw) {
  if (raw === null || raw === undefined) return '';
  const trimmed = String(raw).trim();
  if (!trimmed) return '';
  if (!trimmed.includes(',')) return trimmed;

  // Strip commas only when grouped in standard 3-digit thousands blocks
  const [intPart, fracPart] = trimmed.split('.');
  if (fracPart !== undefined && fracPart.includes(',')) {
    return trimmed; // Invalid comma in fractional part; let parser reject it
  }
  if (/^[+-]?\d{1,3}(?:,\d{3})+$/.test(intPart)) {
    const cleanInt = intPart.replaceAll(',', '');
    return fracPart !== undefined ? `${cleanInt}.${fracPart}` : cleanInt;
  }
  return trimmed;
}

/**
 * Parse a non-negative integer string into a BigInt.
 * Rejects negative numbers, decimals, scientific notation, and non-numeric strings.
 *
 * @param {unknown} raw
 * @returns {{ ok: true, value: bigint } | { ok: false, code: 'empty' | 'invalid' | 'negative' | 'not_integer' }}
 */
export function parseNonNegativeInt(raw) {
  const normalized = normalizeNumericInput(raw);
  if (normalized === '') {
    return { ok: false, code: 'empty' };
  }
  if (!DECIMAL_PATTERN.test(normalized)) {
    return { ok: false, code: 'invalid' };
  }
  if (normalized.startsWith('-')) {
    return { ok: false, code: 'negative' };
  }
  if (!INTEGER_PATTERN.test(normalized)) {
    return { ok: false, code: 'not_integer' };
  }
  return { ok: true, value: BigInt(normalized) };
}

/**
 * Parse a positive integer (>= 1) string into a BigInt.
 *
 * @param {unknown} raw
 * @returns {{ ok: true, value: bigint } | { ok: false, code: 'empty' | 'invalid' | 'negative' | 'not_integer' | 'not_positive' }}
 */
export function parsePositiveInt(raw) {
  const parsed = parseNonNegativeInt(raw);
  if (!parsed.ok) return parsed;
  if (parsed.value <= 0n) {
    return { ok: false, code: 'not_positive' };
  }
  return parsed;
}

/**
 * Parse a non-negative decimal string into a BigInt scaled by 10^maxDecimals.
 * Example: parseNonNegativeDecimal("0.05", 6) -> 50000n.
 *
 * @param {unknown} raw
 * @param {number} maxDecimals
 * @returns {{ ok: true, value: bigint } | { ok: false, code: 'empty' | 'invalid' | 'negative' | 'too_many_decimals' }}
 */
export function parseNonNegativeDecimal(raw, maxDecimals) {
  const normalized = normalizeNumericInput(raw);
  if (normalized === '') {
    return { ok: false, code: 'empty' };
  }
  if (!DECIMAL_PATTERN.test(normalized)) {
    return { ok: false, code: 'invalid' };
  }
  if (normalized.startsWith('-')) {
    return { ok: false, code: 'negative' };
  }

  const unsigned = normalized.startsWith('+') ? normalized.slice(1) : normalized;
  const [rawInt = '0', rawFrac = ''] = unsigned.split('.');

  if (rawFrac.length > maxDecimals) {
    return { ok: false, code: 'too_many_decimals' };
  }

  const intPart = rawInt === '' ? '0' : rawInt;
  const paddedFrac = rawFrac.padEnd(maxDecimals, '0');
  const combined = `${intPart}${paddedFrac}`;

  return { ok: true, value: BigInt(combined) };
}

/**
 * Exact ceiling division for non-negative numerator and positive denominator.
 *
 * @param {bigint} numerator
 * @param {bigint} denominator
 * @returns {bigint}
 */
export function ceilDiv(numerator, denominator) {
  if (denominator <= 0n) {
    throw new RangeError('Denominator must be positive');
  }
  if (numerator <= 0n) {
    return 0n;
  }
  return (numerator + denominator - 1n) / denominator;
}

/**
 * Round a non-negative scaled BigInt from `fromScale` decimal places
 * to `toScale` decimal places using half-up rounding.
 *
 * @param {bigint} value
 * @param {number} fromScale
 * @param {number} toScale
 * @returns {bigint}
 */
export function roundScaledHalfUp(value, fromScale, toScale) {
  if (value < 0n) {
    throw new RangeError('Value must be non-negative');
  }
  if (fromScale === toScale) return value;
  if (fromScale < toScale) {
    return value * 10n ** BigInt(toScale - fromScale);
  }
  const diff = BigInt(fromScale - toScale);
  const factor = 10n ** diff;
  const half = factor / 2n;
  return (value + half) / factor;
}
