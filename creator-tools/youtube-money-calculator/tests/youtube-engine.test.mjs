import test from 'node:test';
import assert from 'node:assert/strict';

import { YOUTUBE_CALCULATOR_CONFIG } from '../src/calculators/youtube-money/config.mjs';
import { calculateYouTubeScenario } from '../src/calculators/youtube-money/engine.mjs';
import { formatBigInt, formatGapUsd, formatUsd } from '../src/shared/format.mjs';

test('PRD Acceptance Example 1: Long videos + Shorts -> $45 total, $100 goal, 3 remaining videos', () => {
  const base = { ...YOUTUBE_CALCULATOR_CONFIG.fictionalExample };

  // Future = Long videos
  const longPlan = calculateYouTubeScenario({ ...base, futureType: 'long' });
  assert.equal(longPlan.currentMonth.valid, true);
  assert.equal(formatUsd(longPlan.currentMonth.longRevenueScaled), '$40.00');
  assert.equal(formatUsd(longPlan.currentMonth.shortsRevenueScaled), '$5.00');
  assert.equal(formatUsd(longPlan.currentMonth.totalRevenueScaled), '$45.00');

  assert.equal(longPlan.goal.status, 'calculated');
  assert.equal(formatUsd(longPlan.goal.gapScaled), '$55.00');
  assert.equal(longPlan.goal.viewsNeeded, 13_750n);
  assert.equal(formatBigInt(longPlan.goal.viewsNeeded), '13,750');
  assert.equal(longPlan.goal.viewsPerVideo, 4_584n);
  assert.equal(formatBigInt(longPlan.goal.viewsPerVideo), '4,584');

  // Future = Shorts (independent 100% scenario, not summed with Long)
  const shortsPlan = calculateYouTubeScenario({ ...base, futureType: 'shorts' });
  assert.equal(shortsPlan.goal.status, 'calculated');
  assert.equal(formatUsd(shortsPlan.goal.gapScaled), '$55.00');
  assert.equal(shortsPlan.goal.viewsNeeded, 1_100_000n);
  assert.equal(formatBigInt(shortsPlan.goal.viewsNeeded), '1,100,000');
  assert.equal(shortsPlan.goal.viewsPerVideo, 366_667n);
  assert.equal(formatBigInt(shortsPlan.goal.viewsPerVideo), '366,667');
});

test('PRD Supplementary Acceptance: 0 current views, $1 goal, $3 RPM, 2 remaining -> 334 total / 167 per video', () => {
  const res = calculateYouTubeScenario({
    longEnabled: true,
    longViews: '0',
    longRpm: '3',
    shortsEnabled: false,
    shortsViews: '',
    shortsRpm: '',
    monthlyGoal: '1',
    remainingVideos: '2',
    futureType: 'long',
  });

  assert.equal(res.currentMonth.valid, true);
  assert.equal(formatUsd(res.currentMonth.totalRevenueScaled), '$0.00');
  assert.equal(res.goal.status, 'calculated');
  assert.equal(formatUsd(res.goal.gapScaled), '$1.00');
  assert.equal(res.goal.viewsNeeded, 334n);
  assert.equal(res.goal.viewsPerVideo, 167n);
});

test('Raw row revenues are summed before rounding to 2 decimal places', () => {
  // Long: 4 views @ $1.00 RPM = $0.004 (displays $0.00)
  // Shorts: 4 views @ $1.00 RPM = $0.004 (displays $0.00)
  // Combined raw = $0.008 -> displays $0.01 (not $0.00!)
  const res = calculateYouTubeScenario({
    longEnabled: true,
    longViews: '4',
    longRpm: '1',
    shortsEnabled: true,
    shortsViews: '4',
    shortsRpm: '1',
    monthlyGoal: '',
    remainingVideos: '',
    futureType: 'long',
  });

  assert.equal(res.currentMonth.valid, true);
  assert.equal(formatUsd(res.currentMonth.longRevenueScaled), '$0.00');
  assert.equal(formatUsd(res.currentMonth.shortsRevenueScaled), '$0.00');
  assert.equal(res.currentMonth.totalRevenueScaled, 8_000_000n);
  assert.equal(formatUsd(res.currentMonth.totalRevenueScaled), '$0.01');
});

test('Empty goal hides planning results without blocking base calculation', () => {
  const res = calculateYouTubeScenario({
    longEnabled: true,
    longViews: '5000',
    longRpm: '4',
    shortsEnabled: false,
    shortsViews: '',
    shortsRpm: '',
    monthlyGoal: '',
    remainingVideos: '',
    futureType: 'long',
  });

  assert.equal(res.currentMonth.valid, true);
  assert.equal(formatUsd(res.currentMonth.totalRevenueScaled), '$20.00');
  assert.equal(res.goal.active, false);
  assert.equal(res.goal.status, 'inactive');
  assert.equal(res.errors.monthlyGoal, null);
  assert.equal(res.errors.remainingVideos, null);
});

test('Zero RPM with positive gap prevents Infinity/NaN and reports cannot reach goal', () => {
  const res = calculateYouTubeScenario({
    longEnabled: true,
    longViews: '1000',
    longRpm: '0',
    shortsEnabled: false,
    shortsViews: '',
    shortsRpm: '',
    monthlyGoal: '50',
    remainingVideos: '4',
    futureType: 'long',
  });

  assert.equal(res.currentMonth.valid, true);
  assert.equal(formatUsd(res.currentMonth.totalRevenueScaled), '$0.00');
  assert.equal(res.goal.status, 'zero_rpm');
  assert.equal(formatUsd(res.goal.gapScaled), '$50.00');
  assert.equal(res.goal.viewsNeeded, null);
  assert.equal(res.goal.viewsPerVideo, null);
  assert.match(res.goal.message, /\$0\.00/);
});

test('Goal already reached (exact or exceeded) shows 0 views needed even when future RPM is 0', () => {
  const res = calculateYouTubeScenario({
    longEnabled: true,
    longViews: '50000',
    longRpm: '4',
    shortsEnabled: false,
    shortsViews: '',
    shortsRpm: '0',
    monthlyGoal: '150',
    remainingVideos: '3',
    futureType: 'shorts',
  });

  assert.equal(res.currentMonth.valid, true);
  assert.equal(formatUsd(res.currentMonth.totalRevenueScaled), '$200.00');
  assert.equal(res.goal.status, 'reached');
  assert.equal(res.goal.gapScaled, 0n);
  assert.equal(res.goal.viewsNeeded, 0n);
  assert.equal(res.goal.viewsPerVideo, 0n);
});

test('Disabled row values do not participate in current month, but its RPM can be used independently in Goal Planner', () => {
  // Long enabled ($40), Shorts disabled (even with views filled in, must NOT be counted!)
  const missingRpm = calculateYouTubeScenario({
    longEnabled: true,
    longViews: '10000',
    longRpm: '4',
    shortsEnabled: false,
    shortsViews: '999999',
    shortsRpm: '',
    monthlyGoal: '100',
    remainingVideos: '3',
    futureType: 'shorts',
  });

  assert.equal(missingRpm.currentMonth.valid, true);
  assert.equal(formatUsd(missingRpm.currentMonth.totalRevenueScaled), '$40.00');
  assert.equal(missingRpm.goal.status, 'missing_rpm');
  assert.equal(formatUsd(missingRpm.goal.gapScaled), '$60.00');
  assert.equal(missingRpm.goal.viewsNeeded, null);
  assert.ok(missingRpm.errors.futureRpm);
  assert.match(missingRpm.errors.futureRpm, /do not need to enable Shorts/i);

  // Now supply Shorts RPM while keeping Shorts disabled for current month
  const withRpm = calculateYouTubeScenario({
    longEnabled: true,
    longViews: '10000',
    longRpm: '4',
    shortsEnabled: false,
    shortsViews: '999999',
    shortsRpm: '0.05',
    monthlyGoal: '100',
    remainingVideos: '3',
    futureType: 'shorts',
  });

  assert.equal(withRpm.currentMonth.valid, true);
  assert.equal(formatUsd(withRpm.currentMonth.totalRevenueScaled), '$40.00');
  assert.equal(withRpm.goal.status, 'calculated');
  assert.equal(withRpm.goal.viewsNeeded, 1_200_000n);
  assert.equal(withRpm.goal.viewsPerVideo, 400_000n);
});

test('Disabling both rows reports error and clears totals and goal results', () => {
  const res = calculateYouTubeScenario({
    longEnabled: false,
    longViews: '10000',
    longRpm: '4',
    shortsEnabled: false,
    shortsViews: '100000',
    shortsRpm: '0.05',
    monthlyGoal: '100',
    remainingVideos: '3',
    futureType: 'long',
  });

  assert.equal(res.currentMonth.valid, false);
  assert.equal(res.currentMonth.totalRevenueScaled, null);
  assert.ok(res.errors.rows);
  assert.equal(res.goal.gapScaled, null);
  assert.equal(res.goal.viewsNeeded, null);
});

test('Invalid inputs produce clear field errors and clear affected stale results', () => {
  // Negative views, >6 decimals RPM, >2 decimals goal, 0 remaining videos
  const res = calculateYouTubeScenario({
    longEnabled: true,
    longViews: '-500',
    longRpm: '1.1234567',
    shortsEnabled: true,
    shortsViews: '10.5',
    shortsRpm: '-0.05',
    monthlyGoal: '100.999',
    remainingVideos: '0',
    futureType: 'long',
  });

  assert.equal(res.currentMonth.valid, false);
  assert.equal(res.currentMonth.totalRevenueScaled, null);
  assert.ok(res.errors.longViews);
  assert.ok(res.errors.longRpm);
  assert.ok(res.errors.shortsViews);
  assert.ok(res.errors.shortsRpm);
  assert.ok(res.errors.monthlyGoal);
  assert.ok(res.errors.remainingVideos);
  assert.equal(res.goal.gapScaled, null);
  assert.equal(res.goal.viewsNeeded, null);
  assert.equal(res.goal.viewsPerVideo, null);
});

test('Invalid goal-only input keeps current month earnings intact while clearing goal outputs', () => {
  const res = calculateYouTubeScenario({
    longEnabled: true,
    longViews: '10000',
    longRpm: '4',
    shortsEnabled: false,
    shortsViews: '',
    shortsRpm: '',
    monthlyGoal: '-50',
    remainingVideos: '2',
    futureType: 'long',
  });

  assert.equal(res.currentMonth.valid, true);
  assert.equal(formatUsd(res.currentMonth.totalRevenueScaled), '$40.00');
  assert.ok(res.errors.monthlyGoal);
  assert.equal(res.goal.gapScaled, null);
  assert.equal(res.goal.viewsNeeded, null);
});

test('High-precision 6-decimal RPM and very large view counts remain exact', () => {
  // 1,000,000,000 views * $0.000001 / 1,000 = $1.00 exact
  const res = calculateYouTubeScenario({
    longEnabled: true,
    longViews: '1,000,000,000',
    longRpm: '0.000001',
    shortsEnabled: false,
    shortsViews: '',
    shortsRpm: '',
    monthlyGoal: '2.00',
    remainingVideos: '1',
    futureType: 'long',
  });

  assert.equal(res.currentMonth.valid, true);
  assert.equal(formatUsd(res.currentMonth.totalRevenueScaled), '$1.00');
  assert.equal(res.goal.status, 'calculated');
  assert.equal(formatUsd(res.goal.gapScaled), '$1.00');
  assert.equal(res.goal.viewsNeeded, 1_000_000_000n);
  assert.equal(res.goal.viewsPerVideo, 1_000_000_000n);
});

test('BUG-001 regression: sub-cent positive gap formats as "Less than $0.01" while keeping exact view ceiling math', () => {
  // 999 views @ $1.00 RPM = $0.999 -> displays $1.00, but actual raw gap to $1.00 goal is $0.001 (1,000,000n)
  const res = calculateYouTubeScenario({
    longEnabled: true,
    longViews: '999',
    longRpm: '1',
    shortsEnabled: false,
    shortsViews: '',
    shortsRpm: '',
    monthlyGoal: '1.00',
    remainingVideos: '2',
    futureType: 'long',
  });

  assert.equal(res.currentMonth.valid, true);
  assert.equal(res.goal.status, 'calculated');
  assert.equal(res.goal.gapScaled, 1_000_000n); // $0.001 exact
  assert.equal(formatGapUsd(res.goal.gapScaled), 'Less than $0.01');
  // ceil($0.001 * 1000 / $1.00) = 1 view total; ceil(1 / 2) = 1 view per video
  assert.equal(res.goal.viewsNeeded, 1n);
  assert.equal(res.goal.viewsPerVideo, 1n);

  // Also test sub-cent gap with $0.05 Shorts RPM: ceil($0.001 * 1000 / $0.05) = 20 engaged views
  const shortsRes = calculateYouTubeScenario({
    longEnabled: true,
    longViews: '999',
    longRpm: '1',
    shortsEnabled: false,
    shortsViews: '',
    shortsRpm: '0.05',
    monthlyGoal: '1.00',
    remainingVideos: '3',
    futureType: 'shorts',
  });

  assert.equal(shortsRes.goal.gapScaled, 1_000_000n);
  assert.equal(formatGapUsd(shortsRes.goal.gapScaled), 'Less than $0.01');
  assert.equal(shortsRes.goal.viewsNeeded, 20n);
  assert.equal(shortsRes.goal.viewsPerVideo, 7n); // ceil(20 / 3) = 7
});

test('V1.1 default state: Long videos ON, Shorts OFF; entering only Long 10,000 @ $4 shows $40.00 immediately', () => {
  const defaults = YOUTUBE_CALCULATOR_CONFIG.emptyState;
  assert.equal(defaults.longEnabled, true);
  assert.equal(defaults.shortsEnabled, false);

  // Entering only Long views + RPM with default state produces $40.00 immediately
  const res = calculateYouTubeScenario({
    ...defaults,
    longViews: '10000',
    longRpm: '4',
  });

  assert.equal(res.currentMonth.valid, true);
  assert.equal(res.currentMonth.longEnabled, true);
  assert.equal(res.currentMonth.shortsEnabled, false);
  assert.equal(formatUsd(res.currentMonth.longRevenueScaled), '$40.00');
  assert.equal(res.currentMonth.shortsRevenueScaled, null);
  assert.equal(formatUsd(res.currentMonth.totalRevenueScaled), '$40.00');
  assert.equal(res.errors.shortsViews, null);
  assert.equal(res.errors.shortsRpm, null);

  // Try example still enables both Long videos and Shorts
  assert.equal(YOUTUBE_CALCULATOR_CONFIG.fictionalExample.longEnabled, true);
  assert.equal(YOUTUBE_CALCULATOR_CONFIG.fictionalExample.shortsEnabled, true);
});
