/**
 * Pure exact-decimal calculation engine for YouTube Money Calculator (Shorts & Long Videos).
 *
 * Math conventions (per YouTube official RPM definition):
 * - RPM is post-revenue-share earnings per 1,000 views (or engaged views for Shorts).
 * - Row revenue (raw) = views * rpm / 1000 = (views * rpmMicros) / 10^9.
 * - Total revenue (raw) = sum of enabled row raw revenues, rounded to 2 decimals only for display.
 * - Remaining gap = max(0, goal - totalRevenueRaw).
 * - Required views = ceil(gap * 1000 / futureRpm) = ceil(gapScaled / futureRpmMicros).
 * - Views per video = ceil(requiredViews / remainingVideos).
 */

import {
  ceilDiv,
  parseNonNegativeDecimal,
  parseNonNegativeInt,
  parsePositiveInt,
} from '../../shared/decimal.mjs';
import {
  getDecimalError,
  getNonNegativeIntError,
  getPositiveIntError,
} from '../../shared/validation.mjs';
import { YOUTUBE_CALCULATOR_CONFIG } from './config.mjs';

const { rpmMaxDecimals, goalMaxDecimals } = YOUTUBE_CALCULATOR_CONFIG;
const CENTS_TO_REVENUE_SCALE = 10_000_000n; // 10^2 -> 10^9

/**
 * Evaluate both current-month estimated earnings and optional monthly goal planning.
 *
 * @param {{
 *   longEnabled: boolean,
 *   longViews: string,
 *   longRpm: string,
 *   shortsEnabled: boolean,
 *   shortsViews: string,
 *   shortsRpm: string,
 *   monthlyGoal: string,
 *   remainingVideos: string,
 *   futureType: 'long' | 'shorts'
 * }} input
 */
export function calculateYouTubeScenario(input) {
  const futureType = input.futureType === 'shorts' ? 'shorts' : 'long';
  const errors = {
    rows: null,
    longViews: null,
    longRpm: null,
    shortsViews: null,
    shortsRpm: null,
    monthlyGoal: null,
    remainingVideos: null,
    futureRpm: null,
  };

  // 1. Evaluate Long Videos row (only participates in current month when enabled)
  let longRevenueScaled = null;
  let longRowValid = true;
  if (input.longEnabled) {
    const viewsParsed = parseNonNegativeInt(input.longViews);
    const rpmParsed = parseNonNegativeDecimal(input.longRpm, rpmMaxDecimals);

    if (!viewsParsed.ok) {
      errors.longViews = getNonNegativeIntError(viewsParsed.code, 'Long video views');
      longRowValid = false;
    }
    if (!rpmParsed.ok) {
      errors.longRpm = getDecimalError(rpmParsed.code, 'Long video RPM', rpmMaxDecimals);
      longRowValid = false;
    }
    if (longRowValid) {
      longRevenueScaled = viewsParsed.value * rpmParsed.value;
    }
  }

  // 2. Evaluate Shorts row (only participates in current month when enabled)
  let shortsRevenueScaled = null;
  let shortsRowValid = true;
  if (input.shortsEnabled) {
    const viewsParsed = parseNonNegativeInt(input.shortsViews);
    const rpmParsed = parseNonNegativeDecimal(input.shortsRpm, rpmMaxDecimals);

    if (!viewsParsed.ok) {
      errors.shortsViews = getNonNegativeIntError(viewsParsed.code, 'Shorts engaged views');
      shortsRowValid = false;
    }
    if (!rpmParsed.ok) {
      errors.shortsRpm = getDecimalError(rpmParsed.code, 'Shorts RPM', rpmMaxDecimals);
      shortsRowValid = false;
    }
    if (shortsRowValid) {
      shortsRevenueScaled = viewsParsed.value * rpmParsed.value;
    }
  }

  // 3. Aggregate Current Month Totals
  const hasEnabledRow = Boolean(input.longEnabled || input.shortsEnabled);
  if (!hasEnabledRow) {
    errors.rows = 'Enable at least one format (Long videos or Shorts) to estimate current-month earnings.';
  }

  const currentMonthValid = hasEnabledRow && longRowValid && shortsRowValid;
  const totalRevenueScaled = currentMonthValid
    ? (input.longEnabled ? longRevenueScaled : 0n) + (input.shortsEnabled ? shortsRevenueScaled : 0n)
    : null;

  const currentMonth = {
    valid: currentMonthValid,
    longEnabled: Boolean(input.longEnabled),
    shortsEnabled: Boolean(input.shortsEnabled),
    longRevenueScaled,
    shortsRevenueScaled,
    totalRevenueScaled,
  };

  // 4. Evaluate Optional Goal Planner
  const goalRaw = input.monthlyGoal === null || input.monthlyGoal === undefined
    ? ''
    : String(input.monthlyGoal).trim();

  if (goalRaw === '') {
    // Empty goal hides planning results without blocking base calculation.
    // Still validate remainingVideos if the user typed an invalid non-empty value.
    const remRaw = input.remainingVideos === null || input.remainingVideos === undefined
      ? ''
      : String(input.remainingVideos).trim();
    if (remRaw !== '') {
      const remCheck = parsePositiveInt(remRaw);
      if (!remCheck.ok) {
        errors.remainingVideos = getPositiveIntError(remCheck.code, 'Remaining planned videos');
      }
    }

    return {
      currentMonth,
      goal: {
        active: false,
        status: 'inactive',
        futureType,
        goalScaled: null,
        gapScaled: null,
        viewsNeeded: null,
        viewsPerVideo: null,
        remainingVideos: null,
        futureRpmMicros: null,
        message: null,
      },
      errors,
    };
  }

  // Goal is active
  const goalParsed = parseNonNegativeDecimal(goalRaw, goalMaxDecimals);
  if (!goalParsed.ok) {
    errors.monthlyGoal = getDecimalError(goalParsed.code, 'Monthly revenue goal', goalMaxDecimals);
  }

  const remParsed = parsePositiveInt(input.remainingVideos);
  if (!remParsed.ok && remParsed.code !== 'empty') {
    errors.remainingVideos = getPositiveIntError(remParsed.code, 'Remaining planned videos');
  }

  const futureRpmField = futureType === 'long' ? 'longRpm' : 'shortsRpm';
  const futureLabel = futureType === 'long' ? 'Long video' : 'Shorts';
  const futureEnabledInCurrent = futureType === 'long' ? input.longEnabled : input.shortsEnabled;
  const futureRpmRaw = futureType === 'long' ? input.longRpm : input.shortsRpm;
  const futureRpmParsed = parseNonNegativeDecimal(futureRpmRaw, rpmMaxDecimals);

  // If the future type is NOT enabled in current month, still flag malformed/negative RPM immediately
  if (!futureEnabledInCurrent && !futureRpmParsed.ok && futureRpmParsed.code !== 'empty') {
    errors[futureRpmField] = getDecimalError(
      futureRpmParsed.code,
      `${futureLabel} RPM`,
      rpmMaxDecimals,
    );
  }

  if (!currentMonthValid || !goalParsed.ok) {
    // Base earnings or goal amount invalid -> clear affected goal outputs
    if (!remParsed.ok && remParsed.code === 'empty') {
      errors.remainingVideos = getPositiveIntError('empty', 'Remaining planned videos');
    }
    return {
      currentMonth,
      goal: {
        active: true,
        status: 'invalid',
        futureType,
        goalScaled: goalParsed.ok ? goalParsed.value * CENTS_TO_REVENUE_SCALE : null,
        gapScaled: null,
        viewsNeeded: null,
        viewsPerVideo: null,
        remainingVideos: remParsed.ok ? remParsed.value : null,
        futureRpmMicros: futureRpmParsed.ok ? futureRpmParsed.value : null,
        message: null,
      },
      errors,
    };
  }

  const goalScaled = goalParsed.value * CENTS_TO_REVENUE_SCALE;
  const gapScaled = goalScaled > totalRevenueScaled ? goalScaled - totalRevenueScaled : 0n;

  // Case A: Monthly goal is already reached (gap === 0)
  // Even if future RPM is $0 (or not filled), show 0 views needed.
  if (gapScaled === 0n) {
    const hasInvalidRpm = !futureRpmParsed.ok && futureRpmParsed.code !== 'empty';
    const hasInvalidRem = !remParsed.ok && remParsed.code !== 'empty';

    if (hasInvalidRpm) {
      errors.futureRpm = errors[futureRpmField];
    }

    return {
      currentMonth,
      goal: {
        active: true,
        status: 'reached',
        futureType,
        goalScaled,
        gapScaled: 0n,
        viewsNeeded: 0n,
        viewsPerVideo: hasInvalidRem ? null : 0n,
        remainingVideos: remParsed.ok ? remParsed.value : null,
        futureRpmMicros: futureRpmParsed.ok ? futureRpmParsed.value : null,
        message: 'Goal reached! Your current-month estimate already meets or exceeds this monthly target.',
      },
      errors,
    };
  }

  // Case B: Remaining gap > 0
  if (!remParsed.ok && remParsed.code === 'empty') {
    errors.remainingVideos = getPositiveIntError('empty', 'Remaining planned videos');
  }

  if (!futureRpmParsed.ok) {
    if (futureRpmParsed.code === 'empty') {
      const noEnableHint = futureEnabledInCurrent
        ? ''
        : ` You do not need to enable ${futureType === 'long' ? 'Long videos' : 'Shorts'} in this month's earnings.`;
      const msg = `Enter a ${futureLabel} RPM to calculate required ${futureType === 'long' ? 'views' : 'engaged views'}.${noEnableHint}`;
      errors.futureRpm = msg;
      if (!errors[futureRpmField]) {
        errors[futureRpmField] = `Enter ${futureLabel} RPM for the goal planner.`;
      }
      return {
        currentMonth,
        goal: {
          active: true,
          status: 'missing_rpm',
          futureType,
          goalScaled,
          gapScaled,
          viewsNeeded: null,
          viewsPerVideo: null,
          remainingVideos: remParsed.ok ? remParsed.value : null,
          futureRpmMicros: null,
          message: msg,
        },
        errors,
      };
    }

    // Malformed / negative RPM
    errors.futureRpm = errors[futureRpmField];
    return {
      currentMonth,
      goal: {
        active: true,
        status: 'invalid',
        futureType,
        goalScaled,
        gapScaled,
        viewsNeeded: null,
        viewsPerVideo: null,
        remainingVideos: remParsed.ok ? remParsed.value : null,
        futureRpmMicros: null,
        message: errors[futureRpmField],
      },
      errors,
    };
  }

  // Zero RPM with positive gap -> cannot close gap, NEVER return Infinity or NaN
  if (futureRpmParsed.value === 0n) {
    const msg = `Cannot reach the remaining goal with $0.00 ${futureLabel} RPM. Enter a positive RPM to estimate required views.`;
    errors.futureRpm = msg;
    return {
      currentMonth,
      goal: {
        active: true,
        status: 'zero_rpm',
        futureType,
        goalScaled,
        gapScaled,
        viewsNeeded: null,
        viewsPerVideo: null,
        remainingVideos: remParsed.ok ? remParsed.value : null,
        futureRpmMicros: 0n,
        message: msg,
      },
      errors,
    };
  }

  // Positive gap & positive future RPM
  const viewsNeeded = ceilDiv(gapScaled, futureRpmParsed.value);

  if (!remParsed.ok) {
    return {
      currentMonth,
      goal: {
        active: true,
        status: 'missing_remaining_videos',
        futureType,
        goalScaled,
        gapScaled,
        viewsNeeded,
        viewsPerVideo: null,
        remainingVideos: null,
        futureRpmMicros: futureRpmParsed.value,
        message: null,
      },
      errors,
    };
  }

  const viewsPerVideo = ceilDiv(viewsNeeded, remParsed.value);

  return {
    currentMonth,
    goal: {
      active: true,
      status: 'calculated',
      futureType,
      goalScaled,
      gapScaled,
      viewsNeeded,
      viewsPerVideo,
      remainingVideos: remParsed.value,
      futureRpmMicros: futureRpmParsed.value,
      message: null,
    },
    errors,
  };
}
