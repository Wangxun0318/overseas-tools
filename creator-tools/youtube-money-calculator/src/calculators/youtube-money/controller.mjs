/**
 * DOM controller for the YouTube Money Calculator.
 * Keeps state strictly in memory (never persists user revenue data).
 */

import { formatBigInt, formatGapUsd, formatRpm, formatUsd } from '../../shared/format.mjs';
import { YOUTUBE_CALCULATOR_CONFIG } from './config.mjs';
import { calculateYouTubeScenario } from './engine.mjs';

/**
 * Mount the YouTube Money Calculator onto a root element.
 *
 * @param {ParentNode} root
 * @returns {{ getState: () => object, applyExample: () => void, reset: () => void }}
 */
export function initYouTubeCalculator(root = document) {
  const els = {
    // Actions & banners
    tryExampleBtn: root.querySelector('#try-example-btn'),
    resetBtn: root.querySelector('#reset-btn'),
    exampleBanner: root.querySelector('#example-banner'),

    // Row 1: Long videos
    longRow: root.querySelector('#row-long'),
    longEnabled: root.querySelector('#long-enabled'),
    longViews: root.querySelector('#long-views'),
    longRpm: root.querySelector('#long-rpm'),
    longViewsError: root.querySelector('#long-views-error'),
    longRpmError: root.querySelector('#long-rpm-error'),
    longRowEstimate: root.querySelector('#long-row-estimate'),

    // Row 2: Shorts
    shortsRow: root.querySelector('#row-shorts'),
    shortsEnabled: root.querySelector('#shorts-enabled'),
    shortsViews: root.querySelector('#shorts-views'),
    shortsRpm: root.querySelector('#shorts-rpm'),
    shortsViewsError: root.querySelector('#shorts-views-error'),
    shortsRpmError: root.querySelector('#shorts-rpm-error'),
    shortsRowEstimate: root.querySelector('#shorts-row-estimate'),

    // Current month summary
    detailedResults: root.querySelector('#detailed-results'),
    rowsError: root.querySelector('#rows-error'),
    summaryLong: root.querySelector('#summary-long'),
    summaryShorts: root.querySelector('#summary-shorts'),
    summaryTotal: root.querySelector('#summary-total'),

    // Mobile floating summary bar
    mobileStickyBar: root.querySelector('#mobile-sticky-summary'),
    mobileStickyBtn: root.querySelector('#mobile-sticky-summary-btn'),
    mobileSummaryTotal: root.querySelector('#mobile-summary-total'),

    // Goal planner inputs
    monthlyGoal: root.querySelector('#monthly-goal'),
    monthlyGoalError: root.querySelector('#monthly-goal-error'),
    remainingVideos: root.querySelector('#remaining-videos'),
    remainingVideosError: root.querySelector('#remaining-videos-error'),
    futureTypeRadios: Array.from(root.querySelectorAll('input[name="future-type"]')),

    // Goal planner outputs
    goalResultsSection: root.querySelector('#goal-results'),
    goalStatusBanner: root.querySelector('#goal-status-banner'),
    goalGap: root.querySelector('#goal-gap'),
    goalViewsNeededLabel: root.querySelector('#goal-views-needed-label'),
    goalViewsNeeded: root.querySelector('#goal-views-needed'),
    goalViewsPerVideoLabel: root.querySelector('#goal-views-per-video-label'),
    goalViewsPerVideo: root.querySelector('#goal-views-per-video'),
    goalScenarioNote: root.querySelector('#goal-scenario-note'),
    goalFocusRpmBtn: root.querySelector('#goal-focus-rpm-btn'),
  };

  let isExampleActive = false;

  // Track which fields the user has interacted with so a brand-new blank form
  // does not scream errors before the user types anything.
  const touched = new Set();

  function getSelectedFutureType() {
    const checked = els.futureTypeRadios.find((r) => r.checked);
    return checked ? checked.value : 'long';
  }

  function setSelectedFutureType(value) {
    for (const radio of els.futureTypeRadios) {
      radio.checked = radio.value === value;
    }
  }

  function readState() {
    return {
      longEnabled: Boolean(els.longEnabled.checked),
      longViews: els.longViews.value,
      longRpm: els.longRpm.value,
      shortsEnabled: Boolean(els.shortsEnabled.checked),
      shortsViews: els.shortsViews.value,
      shortsRpm: els.shortsRpm.value,
      monthlyGoal: els.monthlyGoal.value,
      remainingVideos: els.remainingVideos.value,
      futureType: getSelectedFutureType(),
    };
  }

  function hasAnyInput(state) {
    return (
      state.longViews.trim() !== '' ||
      state.longRpm.trim() !== '' ||
      state.shortsViews.trim() !== '' ||
      state.shortsRpm.trim() !== '' ||
      state.monthlyGoal.trim() !== '' ||
      state.remainingVideos.trim() !== ''
    );
  }

  function setFieldError(inputEl, errorEl, message, showError) {
    const text = showError && message ? message : '';
    errorEl.textContent = text;
    errorEl.hidden = !text;
    inputEl.setAttribute('aria-invalid', text ? 'true' : 'false');
  }

  function render() {
    const state = readState();
    const result = calculateYouTubeScenario(state);
    const anyInput = hasAnyInput(state);
    const goalActive = result.goal.active;

    // Example banner visibility
    els.exampleBanner.hidden = !isExampleActive;

    // Row enabled / disabled visual states
    // Views input is excluded when disabled; RPM stays editable so Goal Planner can use it independently.
    els.longRow.classList.toggle('is-disabled', !state.longEnabled);
    els.shortsRow.classList.toggle('is-disabled', !state.shortsEnabled);

    // Determine whether to show field errors (show immediately on touched fields,
    // non-empty invalid values, or when user has started filling that row / goal)
    const longRowStarted =
      state.longViews.trim() !== '' || state.longRpm.trim() !== '' || goalActive;
    const shortsRowStarted =
      state.shortsViews.trim() !== '' || state.shortsRpm.trim() !== '' || goalActive;

    const showLongViewsErr =
      touched.has('longViews') ||
      (state.longEnabled && (longRowStarted || (anyInput && !state.shortsEnabled)));
    const showLongRpmErr =
      touched.has('longRpm') ||
      (state.longEnabled && (longRowStarted || (anyInput && !state.shortsEnabled))) ||
      (goalActive && state.futureType === 'long' && result.errors.longRpm !== null);

    const showShortsViewsErr =
      touched.has('shortsViews') ||
      (state.shortsEnabled && (shortsRowStarted || (anyInput && !state.longEnabled)));
    const showShortsRpmErr =
      touched.has('shortsRpm') ||
      (state.shortsEnabled && (shortsRowStarted || (anyInput && !state.longEnabled))) ||
      (goalActive && state.futureType === 'shorts' && result.errors.shortsRpm !== null);

    setFieldError(els.longViews, els.longViewsError, result.errors.longViews, showLongViewsErr);
    setFieldError(els.longRpm, els.longRpmError, result.errors.longRpm, showLongRpmErr);
    setFieldError(els.shortsViews, els.shortsViewsError, result.errors.shortsViews, showShortsViewsErr);
    setFieldError(els.shortsRpm, els.shortsRpmError, result.errors.shortsRpm, showShortsRpmErr);

    setFieldError(
      els.monthlyGoal,
      els.monthlyGoalError,
      result.errors.monthlyGoal,
      touched.has('monthlyGoal') || state.monthlyGoal.trim() !== '',
    );
    setFieldError(
      els.remainingVideos,
      els.remainingVideosError,
      result.errors.remainingVideos,
      touched.has('remainingVideos') ||
        state.remainingVideos.trim() !== '' ||
        (goalActive && result.goal.gapScaled !== null && result.goal.gapScaled > 0n),
    );

    // Both-rows-disabled error
    els.rowsError.textContent = result.errors.rows || '';
    els.rowsError.hidden = !result.errors.rows;

    // Row-level & summary current-month estimates
    if (!state.longEnabled) {
      els.longRowEstimate.textContent = 'Excluded';
      els.longRowEstimate.classList.add('is-muted');
      els.summaryLong.textContent = 'Excluded';
      els.summaryLong.classList.add('is-muted');
    } else if (result.currentMonth.longRevenueScaled !== null) {
      const formatted = formatUsd(result.currentMonth.longRevenueScaled);
      els.longRowEstimate.textContent = formatted;
      els.longRowEstimate.classList.remove('is-muted');
      els.summaryLong.textContent = formatted;
      els.summaryLong.classList.remove('is-muted');
    } else {
      els.longRowEstimate.textContent = '—';
      els.longRowEstimate.classList.add('is-muted');
      els.summaryLong.textContent = '—';
      els.summaryLong.classList.add('is-muted');
    }

    if (!state.shortsEnabled) {
      els.shortsRowEstimate.textContent = 'Excluded';
      els.shortsRowEstimate.classList.add('is-muted');
      els.summaryShorts.textContent = 'Excluded';
      els.summaryShorts.classList.add('is-muted');
    } else if (result.currentMonth.shortsRevenueScaled !== null) {
      const formatted = formatUsd(result.currentMonth.shortsRevenueScaled);
      els.shortsRowEstimate.textContent = formatted;
      els.shortsRowEstimate.classList.remove('is-muted');
      els.summaryShorts.textContent = formatted;
      els.summaryShorts.classList.remove('is-muted');
    } else {
      els.shortsRowEstimate.textContent = '—';
      els.shortsRowEstimate.classList.add('is-muted');
      els.summaryShorts.textContent = '—';
      els.summaryShorts.classList.add('is-muted');
    }

    if (result.currentMonth.valid && result.currentMonth.totalRevenueScaled !== null) {
      const formattedTotal = formatUsd(result.currentMonth.totalRevenueScaled);
      els.summaryTotal.textContent = formattedTotal;
      els.summaryTotal.classList.remove('is-muted');
      if (els.mobileSummaryTotal) {
        els.mobileSummaryTotal.textContent = formattedTotal;
        els.mobileSummaryTotal.classList.remove('is-muted');
      }
    } else {
      els.summaryTotal.textContent = '—';
      els.summaryTotal.classList.add('is-muted');
      if (els.mobileSummaryTotal) {
        els.mobileSummaryTotal.textContent = '—';
        els.mobileSummaryTotal.classList.add('is-muted');
      }
    }

    // Goal Planner Results
    if (!goalActive) {
      els.goalResultsSection.hidden = true;
      return;
    }

    els.goalResultsSection.hidden = false;
    const isShorts = result.goal.futureType === 'shorts';
    const unitLabel = isShorts ? 'engaged views' : 'views';
    const formatTitle = isShorts ? 'Shorts' : 'Long videos';

    els.goalViewsNeededLabel.textContent = `Additional ${unitLabel} needed`;
    els.goalViewsPerVideoLabel.textContent = `Minimum average ${unitLabel} per video`;

    // Clear banner styles first
    els.goalStatusBanner.className = 'status-banner';
    els.goalStatusBanner.hidden = true;
    els.goalFocusRpmBtn.hidden = true;

    // Gap display
    const formattedGap = result.goal.gapScaled !== null ? formatGapUsd(result.goal.gapScaled) : null;
    if (formattedGap !== null) {
      els.goalGap.textContent = formattedGap;
      els.goalGap.classList.remove('is-muted');
    } else {
      els.goalGap.textContent = '—';
      els.goalGap.classList.add('is-muted');
    }

    // Views needed display
    if (result.goal.viewsNeeded !== null) {
      els.goalViewsNeeded.textContent = formatBigInt(result.goal.viewsNeeded);
      els.goalViewsNeeded.classList.remove('is-muted');
    } else {
      els.goalViewsNeeded.textContent = '—';
      els.goalViewsNeeded.classList.add('is-muted');
    }

    // Views per video display
    if (result.goal.viewsPerVideo !== null) {
      els.goalViewsPerVideo.textContent = formatBigInt(result.goal.viewsPerVideo);
      els.goalViewsPerVideo.classList.remove('is-muted');
    } else {
      els.goalViewsPerVideo.textContent = '—';
      els.goalViewsPerVideo.classList.add('is-muted');
    }

    // Status-specific messaging
    if (result.goal.status === 'reached') {
      els.goalStatusBanner.textContent = result.goal.message;
      els.goalStatusBanner.classList.add('is-success');
      els.goalStatusBanner.hidden = false;
      els.goalScenarioNote.textContent =
        'Your current-month estimate already covers this monthly goal (0 additional views needed).';
    } else if (result.goal.status === 'zero_rpm') {
      els.goalStatusBanner.textContent = result.goal.message;
      els.goalStatusBanner.classList.add('is-warning');
      els.goalStatusBanner.hidden = false;
      els.goalFocusRpmBtn.textContent = `Update ${formatTitle} RPM`;
      els.goalFocusRpmBtn.hidden = false;
      els.goalScenarioNote.textContent =
        `A positive ${formatTitle} RPM is required to close the remaining gap (${formattedGap}).`;
    } else if (result.goal.status === 'missing_rpm') {
      els.goalStatusBanner.textContent = result.goal.message;
      els.goalStatusBanner.classList.add('is-info');
      els.goalStatusBanner.hidden = false;
      els.goalFocusRpmBtn.textContent = `Enter ${formatTitle} RPM`;
      els.goalFocusRpmBtn.hidden = false;
      els.goalScenarioNote.textContent =
        `Waiting for ${formatTitle} RPM to calculate how many ${unitLabel} are needed to cover the remaining gap (${formattedGap}).`;
    } else if (result.goal.status === 'calculated') {
      const rpmText = formatRpm(result.goal.futureRpmMicros);
      const countText = formatBigInt(result.goal.remainingVideos);
      const plural = result.goal.remainingVideos === 1n ? 'video' : 'videos';
      els.goalScenarioNote.textContent =
        `Scenario: Closing the remaining gap (${formattedGap}) using 100% ${formatTitle} at ${rpmText} RPM across ${countText} planned ${plural}. Do not add Long video and Shorts view targets together.`;
    } else if (result.goal.status === 'missing_remaining_videos') {
      els.goalScenarioNote.textContent =
        `Enter your remaining planned ${formatTitle.toLowerCase()} count to calculate the minimum average ${unitLabel} per video.`;
    } else {
      els.goalScenarioNote.textContent =
        'Fix the highlighted fields above to calculate your remaining revenue gap and view targets.';
    }
  }

  function applyExample() {
    const ex = YOUTUBE_CALCULATOR_CONFIG.fictionalExample;
    els.longEnabled.checked = ex.longEnabled;
    els.longViews.value = ex.longViews;
    els.longRpm.value = ex.longRpm;
    els.shortsEnabled.checked = ex.shortsEnabled;
    els.shortsViews.value = ex.shortsViews;
    els.shortsRpm.value = ex.shortsRpm;
    els.monthlyGoal.value = ex.monthlyGoal;
    els.remainingVideos.value = ex.remainingVideos;
    setSelectedFutureType(ex.futureType);
    isExampleActive = true;
    touched.clear();
    render();
  }

  function reset() {
    const empty = YOUTUBE_CALCULATOR_CONFIG.emptyState;
    els.longEnabled.checked = empty.longEnabled;
    els.longViews.value = empty.longViews;
    els.longRpm.value = empty.longRpm;
    els.shortsEnabled.checked = empty.shortsEnabled;
    els.shortsViews.value = empty.shortsViews;
    els.shortsRpm.value = empty.shortsRpm;
    els.monthlyGoal.value = empty.monthlyGoal;
    els.remainingVideos.value = empty.remainingVideos;
    setSelectedFutureType(empty.futureType);
    isExampleActive = false;
    touched.clear();
    render();
  }

  // Bind input listeners
  const fieldBindings = [
    ['longViews', els.longViews],
    ['longRpm', els.longRpm],
    ['shortsViews', els.shortsViews],
    ['shortsRpm', els.shortsRpm],
    ['monthlyGoal', els.monthlyGoal],
    ['remainingVideos', els.remainingVideos],
  ];

  for (const [key, inputEl] of fieldBindings) {
    inputEl.addEventListener('input', () => {
      touched.add(key);
      isExampleActive = false;
      render();
    });
    inputEl.addEventListener('blur', () => {
      if (inputEl.value.trim() !== '') {
        touched.add(key);
      }
      render();
    });
  }

  els.longEnabled.addEventListener('change', () => {
    isExampleActive = false;
    render();
  });

  els.shortsEnabled.addEventListener('change', () => {
    isExampleActive = false;
    render();
  });

  for (const radio of els.futureTypeRadios) {
    radio.addEventListener('change', () => {
      render();
    });
  }

  els.tryExampleBtn.addEventListener('click', applyExample);
  els.resetBtn.addEventListener('click', reset);

  els.goalFocusRpmBtn.addEventListener('click', () => {
    const targetInput = getSelectedFutureType() === 'shorts' ? els.shortsRpm : els.longRpm;
    targetInput.focus();
    targetInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // Mobile floating summary bar: click to jump to detailed results;
  // hide while text inputs are focused so it never obscures inputs or the soft keyboard.
  if (els.mobileStickyBtn && els.detailedResults) {
    els.mobileStickyBtn.addEventListener('click', () => {
      els.detailedResults.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  if (els.mobileStickyBar) {
    const textInputs = fieldBindings.map(([, el]) => el).filter(Boolean);
    const updateKeyboardVisibility = () => {
      const active = document.activeElement;
      const isTyping = textInputs.includes(active);
      els.mobileStickyBar.classList.toggle('is-hidden-for-input', isTyping);
    };

    for (const inputEl of textInputs) {
      inputEl.addEventListener('focus', updateKeyboardVisibility);
      inputEl.addEventListener('blur', () => {
        // Defer slightly so moving directly between inputs keeps bar hidden smoothly
        setTimeout(updateKeyboardVisibility, 60);
      });
    }

    // Also hide when visualViewport shrinks significantly (mobile soft keyboard open)
    if (typeof window !== 'undefined' && window.visualViewport) {
      const baseHeight = window.innerHeight;
      window.visualViewport.addEventListener('resize', () => {
        const keyboardOpen = window.visualViewport.height < baseHeight * 0.78;
        els.mobileStickyBar.classList.toggle('is-keyboard-open', keyboardOpen);
      });
    }
  }

  // Initial render
  render();

  return {
    getState: readState,
    applyExample,
    reset,
  };
}
