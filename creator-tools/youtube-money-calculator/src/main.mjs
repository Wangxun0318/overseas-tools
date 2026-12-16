/**
 * Application entry point for YouTube Money Calculator.
 */

import { initYouTubeCalculator } from './calculators/youtube-money/controller.mjs';

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => initYouTubeCalculator(document));
} else {
  initYouTubeCalculator(document);
}
