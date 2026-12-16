/**
 * Shared validation message builders for calculator inputs.
 * Keeps error copy clear, concise, and consistent across calculators.
 */

/**
 * Map a parseNonNegativeInt error code to a user-facing English message.
 *
 * @param {'empty' | 'invalid' | 'negative' | 'not_integer'} code
 * @param {string} label
 * @returns {string}
 */
export function getNonNegativeIntError(code, label) {
  switch (code) {
    case 'empty':
      return `Enter ${label}.`;
    case 'negative':
      return `${label} cannot be negative.`;
    case 'not_integer':
      return `${label} must be a whole number.`;
    case 'invalid':
    default:
      return `Enter a valid whole number for ${label}.`;
  }
}

/**
 * Map a parsePositiveInt error code to a user-facing English message.
 *
 * @param {'empty' | 'invalid' | 'negative' | 'not_integer' | 'not_positive'} code
 * @param {string} label
 * @returns {string}
 */
export function getPositiveIntError(code, label) {
  switch (code) {
    case 'empty':
      return `Enter ${label}.`;
    case 'negative':
    case 'not_positive':
      return `${label} must be a whole number of at least 1.`;
    case 'not_integer':
      return `${label} must be a whole number.`;
    case 'invalid':
    default:
      return `Enter a valid whole number of at least 1 for ${label}.`;
  }
}

/**
 * Map a parseNonNegativeDecimal error code to a user-facing English message.
 *
 * @param {'empty' | 'invalid' | 'negative' | 'too_many_decimals'} code
 * @param {string} label
 * @param {number} maxDecimals
 * @returns {string}
 */
export function getDecimalError(code, label, maxDecimals) {
  switch (code) {
    case 'empty':
      return `Enter ${label}.`;
    case 'negative':
      return `${label} cannot be negative.`;
    case 'too_many_decimals':
      return `${label} supports up to ${maxDecimals} decimal places.`;
    case 'invalid':
    default:
      return `Enter a valid USD amount for ${label}.`;
  }
}
